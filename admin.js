const $ = id => document.getElementById(id);
const api = 'https://api.github.com/repos/shaiknagurbabu/shaik-nabi-tilers/contents/products.js';
const prefix = 'const shopProducts = ';
let credential = '';
let revision = '';
let products = [];

async function request(method, body) {
  const response = await fetch(api, {
    method,
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + credential, Accept: 'application/vnd.github+json' },
    body: body && JSON.stringify(body)
  });
  if (!response.ok) throw Error('GitHub returned ' + response.status + '. Check token access or reconnect to reload the latest products.');
  return response.json();
}

function selectProduct() {
  const item = products.find(product => product.id === $('existing').value);
  $('product').reset();
  $('remove').disabled = !item;
  if (!item) return;
  for (const key of ['name', 'category', 'price', 'description']) $(key).value = item[key];
}

function refresh() {
  $('existing').replaceChildren(new Option('Add a new product', ''), ...products.map(item => new Option(item.name, item.id)));
  selectProduct();
}

$('login').addEventListener('submit', async event => {
  event.preventDefault();
  credential = $('token').value.trim();
  $('token').value = '';
  const button = $('login').querySelector('button');
  button.disabled = true;
  try {
    const file = await request('GET');
    const bytes = Uint8Array.from(atob(file.content), char => char.charCodeAt(0));
    const source = new TextDecoder().decode(bytes).trim();
    if (!source.startsWith(prefix) || !source.endsWith(';')) throw Error('The product file has an unexpected format.');
    products = JSON.parse(source.slice(prefix.length, -1));
    revision = file.sha;
    refresh();
    $('editor').hidden = false;
    $('login').hidden = true;
    $('status').textContent = 'Connected to the shop repository.';
  } catch (error) {
    credential = '';
    $('status').textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
$('existing').addEventListener('change', selectProduct);
$('disconnect').addEventListener('click', () => location.reload());

async function preparePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10000000) {
    throw Error('Choose a JPEG, PNG or WebP photo under 10 MB.');
  }
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 720 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/webp', 0.72);
}

async function publish(next) {
  const bytes = new TextEncoder().encode(prefix + JSON.stringify(next, null, 2) + ';\n');
  if (bytes.length > 900000) throw Error('The catalogue photo limit was reached. Remove an old product before adding another.');
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const result = await request('PUT', { message: 'Update shop products', sha: revision, branch: 'main', content: btoa(binary) });
  revision = result.content.sha;
  products = next;
  refresh();
  $('status').textContent = 'Saved to GitHub. Changes appear in the shop after Render finishes deploying.';
}

async function run(action) {
  const controls = [$('disconnect'), $('existing'), ...$('product').querySelectorAll('button')];
  controls.forEach(control => control.disabled = true);
  $('status').textContent = 'Saving…';
  try { await action(); }
  catch (error) { $('status').textContent = error.message; }
  finally {
    controls.forEach(control => control.disabled = false);
    $('remove').disabled = !$('existing').value;
  }
}

$('product').addEventListener('submit', event => {
  event.preventDefault();
  run(async () => {
    const existing = products.find(item => item.id === $('existing').value);
    const name = $('name').value.trim();
    const category = $('category').value;
    const description = $('description').value.trim();
    if (!name || !description) throw Error('Enter the product name and description.');
    const duplicate = products.some(item => item.id !== existing?.id && item.name === name && item.category === category);
    if (duplicate) throw Error('That product name already exists in the collection.');
    const file = $('photo').files[0];
    const photo = file ? await preparePhoto(file) : existing?.photo;
    if (!photo) throw Error('Choose a product photo.');
    const item = { id: existing?.id || crypto.randomUUID(), name, category, description, photo, price: Number($('price').value) };
    await publish(existing ? products.map(row => row.id === item.id ? item : row) : [...products, item]);
  });
});

$('remove').addEventListener('click', () => {
  if (confirm('Remove this product from the public shop?')) {
    run(() => publish(products.filter(item => item.id !== $('existing').value)));
  }
});