// In a new Google Sheet, open Extensions > Apps Script. Replace Code.gs with the
// output of the following command and run main_runCoreJsTests.
// cat tests/compat/gas-runner.gs tests/compat/tests.js tests/compat/common-runner.js

/** @OnlyCurrentDoc */
'use strict';
function main_runCoreJsTests() {
  const results = globalThis.runTests();
  const names = Object.keys(results);
  if (!names.length) throw new Error('No compat tests found');

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const timestamp = Utilities.formatDate(new Date(), spreadsheet.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH-mm-ss.SSS');
  const sheet = spreadsheet.insertSheet(timestamp);
  const passed = names.filter(name => results[name]).length;

  const rows = [
    ['Module', 'Passed'],
    ...names.map(name => [name, Number(results[name])]),
    ['Passed', passed],
    ['Failed', names.length - passed],
  ];
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
  sheet.getRange(2, 1, names.length, 2).setBackgrounds(names.map(name => {
    const color = results[name] ? '#D8EAD3' : '#F8CECC';
    return [color, color];
  }));
  sheet.setFrozenRows(1);
  sheet.autoResizeColumn(1);
}
