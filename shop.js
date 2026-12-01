const categories = Object.fromEntries(Object.entries(collectionData).map(([category, details]) => [
  category,
  { title: details.title, options: Object.keys(details.styles) }
]));
const dialog = document.querySelector('#details');
const requestForm = document.querySelector('#request');
const option = document.querySelector('#option');
const notes = document.querySelector('#notes');
const feedback = document.querySelector('#feedback');
const fallback = document.querySelector('#copy-fallback');
const styleTip = document.querySelector('#style-tip');
const cartButton = document.querySelector('#add-to-cart');
const viewCartButton = document.querySelector('#view-cart-from-style');
const detailPhoto = document.querySelector('#detail-photo');
const shortlist = document.querySelector('#shortlist');
const savedItems = document.querySelector('#saved-items');
const copyShortlist = document.querySelector('#copy-shortlist');
const shortlistFeedback = document.querySelector('#shortlist-feedback');
const shortlistFallback = document.querySelector('#shortlist-fallback');
const storageKey = 'shaik-nabi-tilers-shortlist';
let activeCategory;
let editIndex = null;
let saved = [];

try {
  const previous = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(previous)) {
    saved = previous.filter(item => item && Object.hasOwn(categories, item.category)
      && categories[item.category].options.includes(item.style) && typeof item.notes === 'string');
  }
} catch {}

function persistShortlist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

function openDetails(category, style, index = null) {
  editIndex = index;
  activeCategory = category;
  const details = categories[category];
  document.querySelector('#dialog-title').textContent = details.title;
  document.querySelector('#dialog-intro').textContent = 'Choose a style and add details to discuss in store.';
  option.replaceChildren(...details.options.map(label => new Option(label, label)));
  if (style) option.value = style;
  updateStyleTip();
  cartButton.hidden = category === 'stitching' || index !== null;
  viewCartButton.hidden = true;
  notes.value = index === null ? '' : saved[index].notes;
  document.querySelector('#save-request').textContent = index === null ? 'Save to Shortlist' : 'Save Changes';
  feedback.textContent = '';
  fallback.hidden = true;
  dialog.showModal();
}

function updateStyleTip() {
  styleTip.textContent = collectionData[activeCategory].styles[option.value];
  const question = activeCategory === 'stitching'
    ? 'Could you share the price and fitting availability?'
    : 'Could you share the price, available colours or sizes, and stock?';
  const message = 'Hello Shaik Nabi Tilers, I’m interested in ' + option.value + '. ' + question;
  document.querySelector('#ask-style').href = 'https://wa.me/' + shopWhatsApp + '?text=' + encodeURIComponent(message);
  const image = featuredStyles.find(feature => feature.category === activeCategory && feature.style === option.value);
  detailPhoto.hidden = !image;
  if (image) {
    detailPhoto.src = image.photo || 'photos/' + image.file + '.webp';
    detailPhoto.alt = image.alt;
  }
}

option.addEventListener('change', updateStyleTip);

document.querySelectorAll('[data-category]').forEach(button => {
  button.addEventListener('click', () => openDetails(button.dataset.category));
});

const search = document.querySelector('#style-search');
const filter = document.querySelector('#style-filter');
const styles = document.querySelector('#style-list');
const results = document.querySelector('#style-results');

Object.entries(categories).forEach(([category, details]) => {
  filter.append(new Option(details.title, category));
});

document.querySelectorAll('[data-browse]').forEach(button => {
  button.addEventListener('click', () => {
    filter.value = button.dataset.browse;
    search.value = '';
    renderStyles();
    document.querySelector('#style-heading').focus();
  });
});

function renderStyles() {
  const query = search.value.trim().toLowerCase();
  const matches = Object.entries(categories).flatMap(([category, details]) => {
    if (filter.value && filter.value !== category) return [];
    return details.options
      .filter(style => {
        const searchable = [style, details.title, collectionData[category].styles[style]].join(' ').toLowerCase();
        return searchable.includes(query);
      })
      .map(style => {
        const button = document.createElement('button');
        const title = document.createElement('strong');
        const label = document.createElement('small');
        const description = document.createElement('span');
        title.textContent = style;
        label.textContent = details.title;
        description.textContent = collectionData[category].styles[style];
        button.className = 'style-item';
        button.type = 'button';
        button.append(label, title, description);
        if (category !== 'stitching') {
          const price = document.createElement('small');
          price.textContent = productPrice(category, style);
          button.append(price);
        }
        button.addEventListener('click', () => openDetails(category, style));
        return button;
      });
  });
  styles.replaceChildren(...matches);
  results.classList.remove('sr-only');
  results.textContent = matches.length ? `${matches.length} styles found` : 'No styles found. Try another search or category.';
}

function formatItem(item) {
  return [categories[item.category].title, item.style, item.notes].filter(Boolean).join('\n');
}

async function copyText(text, status, field, message = 'Copied. Paste the details into your notes to bring to the shop.') {
  try {
    await navigator.clipboard.writeText(text);
    field.hidden = true;
    status.textContent = message;
  } catch {
    field.value = text;
    field.hidden = false;
    field.focus();
    field.select();
    status.textContent = 'Select and copy the details below.';
  }
}

function getStyleLink(category, style) {
  const link = new URL(document.baseURI);
  link.search = '';
  link.hash = 'collections';
  link.searchParams.set('collection', category);
  link.searchParams.set('style', style);
  return link.href;
}

function openLinkedStyle() {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('collection');
  const style = params.get('style');
  if (Object.hasOwn(categories, category) && categories[category].options.includes(style)) {
    openDetails(category, style);
  }
}

document.querySelector('#share-style').addEventListener('click', () => {
  // Share the public listing without including the visitor's notes.
  copyText(getStyleLink(activeCategory, option.value), feedback, fallback, 'Style link copied.');
});

function readRequest() {
  return { category: activeCategory, style: option.value, notes: notes.value.trim() };
}

cartButton.addEventListener('click', () => {
  const item = readRequest();
  if (item.category === 'stitching') return;
  feedback.textContent = addCartItem(item) ? 'Added to your cart.' : 'This item is already at the cart limit of 99.';
  viewCartButton.hidden = false;
});

viewCartButton.addEventListener('click', () => {
  dialog.close();
  document.querySelector('#open-cart').click();
});

requestForm.addEventListener('submit', event => {
  event.preventDefault();
  copyText('Shaik Nabi Tilers\n' + formatItem(readRequest()), feedback, fallback);
});

function renderShortlist() {
  document.querySelector('#shortlist-count').textContent = saved.length;
  copyShortlist.disabled = !saved.length;
  document.querySelector('#print-shortlist').disabled = !saved.length;
  savedItems.replaceChildren();
  if (!saved.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Your shortlist is empty.';
    savedItems.append(empty);
    return;
  }
  saved.forEach((item, index) => {
    const row = document.createElement('li');
    const copy = document.createElement('p');
    const remove = document.createElement('button');
    copy.textContent = formatItem(item);
    remove.type = 'button';
    remove.className = 'text-button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + item.style);
    remove.addEventListener('click', () => {
      saved.splice(index, 1);
      const persisted = persistShortlist();
      renderShortlist();
      shortlistFallback.hidden = true;
      shortlistFeedback.textContent = persisted ? 'Removed from your shortlist.' : 'Removed for this visit.';
      const next = savedItems.querySelectorAll('li button:first-child');
      (next[index] || next[index - 1] || shortlist.querySelector('.close')).focus();
    });
    const actions = document.createElement('div');
    const edit = document.createElement('button');
    actions.className = 'saved-actions';
    edit.type = 'button';
    edit.className = 'text-button';
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label', 'Edit ' + item.style);
    edit.addEventListener('click', () => {
      shortlist.close();
      openDetails(item.category, item.style, index);
    });
    actions.append(edit, remove);
    row.append(copy, actions);
    savedItems.append(row);
  });
}

function sameItem(first, second) {
  return first.category === second.category && first.style === second.style && first.notes === second.notes;
}

function addItems(items, status, message) {
  const additions = items.filter(item => !saved.some(entry => sameItem(entry, item)));
  if (!additions.length) {
    status.textContent = 'These details are already on your shortlist.';
    return;
  }
  saved.push(...additions);
  status.textContent = persistShortlist() ? message : 'Saved for this visit. Copy your shortlist to keep it.';
  renderShortlist();
}

document.querySelector('#save-request').addEventListener('click', () => {
  const item = readRequest();
  if (editIndex === null) {
    addItems([item], feedback, 'Saved to your shortlist.');
    return;
  }
  saved[editIndex] = item;
  feedback.textContent = persistShortlist() ? 'Your changes are saved.' : 'Changes saved for this visit.';
  renderShortlist();
});

dialog.addEventListener('close', () => {
  if (editIndex === null) return;
  editIndex = null;
  shortlist.showModal();
  (savedItems.querySelector('button') || shortlist.querySelector('.close')).focus();
});

document.querySelector('#open-shortlist').addEventListener('click', () => {
  shortlistFeedback.textContent = '';
  shortlistFallback.hidden = true;
  shortlist.showModal();
});

copyShortlist.addEventListener('click', () => {
  copyText(['Shaik Nabi Tilers – Shortlist', ...saved.map(formatItem)].join('\n\n'), shortlistFeedback, shortlistFallback);
});
search.addEventListener('input', renderStyles);
filter.addEventListener('change', renderStyles);
renderStyles();
renderShortlist();

const gallery = document.querySelector('#featured-grid');
featuredStyles.forEach(feature => {
  const card = document.createElement('button');
  const photo = document.createElement('img');
  const caption = document.createElement('span');
  const category = document.createElement('small');
  const title = document.createElement('strong');
  const note = document.createElement('span');
  card.className = 'feature-card';
  card.type = 'button';
  photo.src = feature.photo || 'photos/' + feature.file + '.webp';
  photo.alt = feature.alt;
  photo.loading = 'lazy';
  photo.width = 640;
  photo.height = 520;
  caption.className = 'feature-caption';
  category.textContent = collectionData[feature.category].title;
  title.textContent = feature.style;
  note.textContent = feature.note;
  caption.append(category, title, note);
  card.append(photo, caption);
  card.addEventListener('click', () => openDetails(feature.category, feature.style));
  gallery.append(card);
});

const looks = {
  everyday: {
    title: 'Light layers for daily wear',
    description: 'Start with a breathable cotton saree and keep the accessories simple.',
    items: [['sarees', 'Cotton saree'], ['bangles', 'Glass bangles']]
  },
  festival: {
    title: 'Festive colour and shine',
    description: 'Pick up an accent colour from the saree border when choosing your bangles.',
    items: [['sarees', 'Festive saree'], ['bangles', 'Festive bangles'], ['stitching', 'Saree blouse stitching']]
  },
  wedding: {
    title: 'A silk look for a wedding guest',
    description: 'Pair a silk saree with matching accessories and plan your blouse fitting ahead of the event.',
    items: [['sarees', 'Silk saree'], ['bangles', 'Matching accessories'], ['stitching', 'Saree blouse stitching']]
  }
};
const occasionButtons = document.querySelectorAll('[data-occasion]');
const occasionIdea = document.querySelector('#occasion-idea');
const lookFeedback = document.querySelector('#look-feedback');
let selectedLook = looks.everyday;

function renderLook(occasion) {
  selectedLook = looks[occasion];
  occasionButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.occasion === occasion)));
  const heading = document.createElement('h3');
  const description = document.createElement('p');
  const list = document.createElement('ul');
  heading.textContent = selectedLook.title;
  description.textContent = selectedLook.description;
  selectedLook.items.forEach(([, style]) => {
    const row = document.createElement('li');
    row.textContent = style;
    list.append(row);
  });
  occasionIdea.replaceChildren(heading, description, list);
  lookFeedback.textContent = '';
}

occasionButtons.forEach(button => button.addEventListener('click', () => renderLook(button.dataset.occasion)));
document.querySelector('#save-look').addEventListener('click', () => {
  const items = selectedLook.items.map(([category, style]) => ({ category, style, notes: '' }));
  addItems(items, lookFeedback, 'Outfit saved to your shortlist.');
});
renderLook('everyday');

const garment = document.querySelector('#garment');
garment.replaceChildren(...categories.stitching.options.map(style => new Option(style, style)));

document.querySelector('#stitching-planner').addEventListener('submit', event => {
  event.preventDefault();
  const fit = document.querySelector('#fit').value;
  const fabric = document.querySelector('#fabric').value.trim();
  const date = document.querySelector('#needed').value;
  const preferences = document.querySelector('#stitch-notes').value.trim();
  const fittingNotes = [
    fit && 'Fit: ' + fit,
    fabric && 'Fabric: ' + fabric,
    date && 'Needed by: ' + new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(date + 'T00:00:00')),
    preferences
  ].filter(Boolean).join('\n');
  const item = { category: 'stitching', style: garment.value, notes: fittingNotes };
  addItems([item], document.querySelector('#planner-feedback'), 'Fitting details saved to your shortlist.');
});

document.querySelector('#print-shortlist').addEventListener('click', () => {
  const printItems = document.querySelector('#print-items');
  printItems.replaceChildren(...saved.map(item => {
    const row = document.createElement('li');
    row.textContent = formatItem(item);
    return row;
  }));
  shortlist.close();
  document.body.classList.add('printing');
  window.print();
});

window.addEventListener('afterprint', () => {
  if (document.body.classList.contains('printing')) {
    document.body.classList.remove('printing');
    shortlist.showModal();
  }
});

openLinkedStyle();
