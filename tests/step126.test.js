// Step 126: editor photo pickers stay light until the guest asks for more photos.
const fs = require('fs');
const assert = require('assert');
const reel = fs.readFileSync(__dirname + '/../app/reel.js', 'utf8');
const post = fs.readFileSync(__dirname + '/../app/post.js', 'utf8');
assert(reel.includes('S.photos.slice(0, 20)'), 'Reel Edits loads no more than 20 source photos on opening');
assert(reel.includes('pickerPage = 20') && reel.includes("text: 'More photos'"), 'Reel picker renders 20 photos per batch and offers More photos');
assert(post.includes('pageSize = 20') && post.includes("text: 'More photos'"), 'Post Edits renders 20 photos per batch and offers More photos');
console.log('all step 126 picker checks passed');
