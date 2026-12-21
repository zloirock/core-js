// Assign the extracted method to the outer object under the outer key.
// Body declarations must stay in their own scope when pure moves the write.
const box = {};
const key = "read";
for ({ at: box[key] } of [[3]]) {
  const box = {};
  const key = "local";
  use(box, key);
}
box.read.call([7], 0);
