// Usage-global loads Map before the logical assignment reads it. The original ||= then sees the constructor
// and skips the write.
Map ||= 1;
