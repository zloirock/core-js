import { HTML_PREFIX } from '../../../../config.js';
import { prepareDocumentScriptTag } from '../../script-tag.js';
import interceptMethod from './intercept-method.js';
import {
  discardFragmentHeaders,
  hasUTF16Charset,
  isEncoded,
  isHTML,
  removeBodyHeaders,
  requiresOriginalBody,
  varyDocument,
} from './html-response-headers.js';

const { nextTick } = process;

const UTF8_BOM = '\xEF\xBB\xBF'; // bytes in the Latin-1 prefix
const GZIP_MAGIC = 0x1F8B;
const UTF16_BE_BOM = 0xFEFF;
const UTF16_LE_BOM = 0xFFFE;

function isBodylessStatus(status) {
  return status < 200 || status === 204 || status === 205 || status === 304;
}

function looksLikeHTML(chunk) {
  if (!chunk) return false;
  const start = ArrayBuffer.isView(chunk)
    ? Buffer.from(chunk.buffer, chunk.byteOffset, Math.min(chunk.byteLength, 64)).toString('latin1')
    : String(chunk).slice(0, 64);
  return /^\s*<(?:!doctype html|html[\s>])/i.test(start);
}

export default function interceptHTMLResponse(request, response, baseUrl, { config, srcFor, scriptTag, warn }) {
  if (request.method === 'HEAD') return;
  const { write, end } = response;
  const chunks = [];
  let bufferedLength = 0;

  const restoreWrite = interceptMethod(response, 'write', interceptWrite);
  const restoreEnd = interceptMethod(response, 'end', interceptEnd);

  function interceptWrite(chunk, ...args) {
    if (!bufferedLength && (response.statusCode === 204 || response.statusCode === 304)) {
      restore();
      return write.call(this, chunk, ...args);
    }
    if (response.statusCode === 205) {
      prepareBodylessHeaders();
      // Node commits the headers on write but accepts body bytes for 205.
      return write.call(this, '', ...args);
    }
    const [encoding, callback] = args;
    if (!isBodylessStatus(response.statusCode)) {
      const hasHTMLType = isHTML(response);
      const mustPreserveBody = requiresOriginalBody(response);
      if (!bufferedLength && (!hasHTMLType || mustPreserveBody)) {
        passThrough(chunk, hasHTMLType);
        return write.call(this, chunk, ...args);
      }
      append(chunk, encoding);
      const isPrefixComplete = bufferedLength >= HTML_PREFIX;
      if (!hasHTMLType || mustPreserveBody || isPrefixComplete || (bufferedLength > 0 && response.headersSent)) {
        return flush({ hasHTMLType, mustPreserveBody, isPrefixComplete }, ...args);
      }
      if (ArrayBuffer.isView(chunk) && chunk.byteLength) chunks[chunks.length - 1] = Buffer.copyBytesFrom(chunk);
    }
    // Node delivers write callbacks on nextTick, ahead of promise microtasks.
    const onWrite = typeof encoding == 'function' ? encoding : callback;
    if (onWrite) nextTick(onWrite);
    return true;
  }

  function interceptEnd(chunk, ...args) {
    if (isBodylessStatus(response.statusCode)) {
      restore();
      prepareBodylessHeaders();
    } else {
      const hasHTMLType = isHTML(response);
      const mustPreserveBody = requiresOriginalBody(response);
      if (!bufferedLength && (!hasHTMLType || mustPreserveBody)) {
        passThrough(chunk, hasHTMLType);
        return end.call(this, chunk, ...args);
      }
      const hasPrefix = bufferedLength > 0;
      if (typeof chunk != 'function') append(chunk, args[0]);
      if (hasPrefix && hasHTMLType && !mustPreserveBody && !response.headersSent) discardFragmentHeaders(response, bufferedLength);
      flush({ hasHTMLType, mustPreserveBody, isPrefixComplete: true });
    }

    const onEnd = typeof chunk == 'function' ? chunk : args.find(arg => typeof arg == 'function');
    return onEnd ? end.call(this, undefined, onEnd) : end.call(this);
  }

  function prepareBodylessHeaders() {
    if (response.headersSent || response.statusCode === 304) return;
    if (bufferedLength) discardFragmentHeaders(response);
    if (response.statusCode === 205
      && response.getHeader('transfer-encoding') === undefined && response.getHeader('trailer') === undefined) {
      response.setHeader('content-length', '0');
    }
  }

  function restore() {
    restoreWrite();
    restoreEnd();
  }

  function passThrough(chunk, hasHTMLType) {
    restore();
    if (!hasHTMLType && looksLikeHTML(chunk)) {
      warn('adapter:undeclared-html', 'a response that begins like an HTML document was not declared as '
        + 'HTML, so no polyfill tag could be inserted into it - set `Content-Type` with '
        + '`res.setHeader` or `res.type`, before the body is written and not through `res.writeHead`');
    }
  }

  function append(chunk, encoding) {
    if (!chunk) return;
    const bytes = ArrayBuffer.isView(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding == 'string' ? encoding : undefined);
    if (bytes.length) {
      chunks.push(bytes);
      bufferedLength += bytes.length;
    }
  }

  function flush({ hasHTMLType, mustPreserveBody, isPrefixComplete }, ...args) {
    restore();
    if (!hasHTMLType && !mustPreserveBody && !response.headersSent) removeBodyHeaders(response);
    if (!bufferedLength) return true;
    const output = hasHTMLType && !mustPreserveBody ? documentChunks(isPrefixComplete) : chunks;
    let isWritable = true;
    for (let i = 0; i < output.length - 1; i++) {
      if (!write.call(response, output[i])) isWritable = false;
    }
    return write.call(response, output.at(-1), ...args) && isWritable;
  }

  function documentChunks(isPrefixComplete) {
    const render = prepareDocumentScriptTag(scriptTag, response.getHeader('content-security-policy'));
    if (render === null) return chunks;
    const prefix = Buffer.concat(chunks, Math.min(bufferedLength, HTML_PREFIX));
    const signature = prefix.length >= 2 ? prefix.readUInt16BE(0) : null;
    if ((!response.headersSent && isEncoded(response)) || signature === GZIP_MAGIC) {
      warn('adapter:compressed', 'the HTML response was already compressed when it reached the '
        + 'polyfill middleware, so no polyfill tag could be inserted - register this middleware AFTER '
        + '`compression`, not before it');
      return chunks;
    }

    if (!isPrefixComplete || hasUTF16Charset(response) || signature === UTF16_BE_BOM || signature === UTF16_LE_BOM) return chunks;

    // Latin-1 preserves each byte, including a UTF-8 character split at HTML_PREFIX.
    const beginning = prefix.toString('latin1');
    const hasUTF8BOM = beginning.startsWith(UTF8_BOM);
    const html = hasUTF8BOM ? beginning.slice(UTF8_BOM.length) : beginning;
    let patched;
    try {
      patched = render(html, {
        src: `${ baseUrl }${ srcFor(request.headers) }`,
        csp: response.getHeader('content-security-policy') ?? null,
      });
    } catch (error) {
      warn('adapter:tag-failed', `the polyfill tag could not be built (${ error.message }), so `
        + 'the page is served exactly as it would be without this middleware');
      return chunks;
    }

    if (response.headersSent) {
      if (patched !== html) {
        warn('adapter:headers-sent', 'the HTML headers were already sent, so automatic tag insertion was skipped. '
          + 'Set the headers with `res.setHeader` rather than `res.writeHead` to allow insertion');
      }
      return chunks;
    }
    if (patched !== html) removeBodyHeaders(response);
    varyDocument(response, config.delivery);

    const first = patched === html ? prefix : Buffer.from(hasUTF8BOM ? UTF8_BOM + patched : patched, 'latin1');
    // The first write to reach HTML_PREFIX flushes, so only the last chunk can extend past it.
    const tailLength = bufferedLength - prefix.length;
    return tailLength ? [first, chunks.at(-1).subarray(-tailLength)] : [first];
  }
}
