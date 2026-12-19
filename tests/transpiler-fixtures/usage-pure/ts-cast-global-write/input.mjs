// A strict assignment needs the global binding even without a read. The cast must
// neither hide the write from usage-global nor turn it into a write to a pure import.
(Promise as any) = 123;
