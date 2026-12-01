if(location.origin!=="https://shaik-nabi-admin.onrender.com"){
  location.replace("https://shaik-nabi-admin.onrender.com/admin.html");
}else{
const $=id=>document.getElementById(id);
let revision=0;
let products=[];
let selectedId = '';
async function request(path,method='GET',data){
  const response=await fetch(path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data&&JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok) throw Error(result.error||'Request failed.');
  return result;
}
function selectProduct(item) {
  selectedId = item?.id || '';
  $('product').reset();
  $('product-title').textContent = item ? 'Edit product' : 'Add product';
  $('save-product').textContent = item ? 'Save Changes' : 'Publish Product';
  if (item) for (const key of ['name','category','price','description']) $(key).value = item[key];
}

function refresh() {
  $('empty-products').hidden = products.length !== 0;
  $('product-list').replaceChildren(...products.map(item => {
    const row = document.createElement('li');
    const photo = document.createElement('img');
    photo.src = item.photo;
    photo.alt = '';
    photo.loading = 'lazy';
    const label = document.createElement('p');
    label.textContent = item.name + ' · ' + new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(item.price);
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'button secondary';
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label','Edit '+item.name);
    edit.onclick = () => { selectProduct(item); $('name').focus(); };
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'button secondary';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label','Delete '+item.name);
    remove.onclick = () => {
      if (confirm('Delete '+item.name+' from the public shop?')) {
        run(() => publish(products.filter(product => product.id !== item.id)));
      }
    };
    row.append(photo,label,edit,remove);
    return row;
  }));
  selectProduct();
}

async function loadEditor(){
  const current=await request('/api/products');
  products=current.products;
  revision=current.rev;
  refresh();
  $('editor').hidden=false;
  $('login').hidden=true;
  $('status').textContent='';
}
async function start(){
  try{await loadEditor();}
  catch{
    try{
      const state=await request('/api/setup');
      $('setup').hidden=!state.setup;
      if(state.setup){
        $('password').autocomplete='new-password';
        $('login').querySelector('button').textContent='Set Password and Sign In';
      }
    }catch(error){$('status').textContent=error.message;}
  }
}
$('login').addEventListener('submit',async event=>{
  event.preventDefault();
  const button=$('login').querySelector('button');
  button.disabled=true;
  try{
    await request('/api/login','POST',{username:$('username').value.trim(),password:$('password').value,setupCode:$('setup-code').value.trim()});
    $('login').reset();
    await loadEditor();
  }catch(error){$('status').textContent=error.message;}
  finally{button.disabled=false;}
});
start();
$('new-product').addEventListener('click', () => { selectProduct(); $('name').focus(); });
$('disconnect').addEventListener('click', async () => {
  try { await request('/api/logout','POST',{}); location.reload(); }
  catch (error) { $('status').textContent=error.message; }
});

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
  const data={products:next,rev:revision};
  if(new TextEncoder().encode(JSON.stringify(data)).length>900000) throw Error('Photo limit reached. Use smaller photos or remove an old product.');
  const result=await request('/api/products','PUT',data);
  revision=result.rev;
  products=next;
  refresh();
  $('status').textContent = 'Product changes published. The storefront may take up to 30 seconds to refresh.';
}

async function run(action) {
  const controls = [$('disconnect'), $('new-product'), ...$('editor').querySelectorAll('#product-list button, #product input, #product select, #product textarea, #product button')];
  controls.forEach(control => control.disabled = true);
  $('status').textContent = 'Saving…';
  try { await action(); }
  catch (error) { $('status').textContent = error.message; }
  finally {
    controls.forEach(control => control.disabled = false);
  }
}

$('product').addEventListener('submit', event => {
  event.preventDefault();
  run(async () => {
    const existing = products.find(item => item.id === selectedId);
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

}