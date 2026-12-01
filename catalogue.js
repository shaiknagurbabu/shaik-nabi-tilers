// Labels are stored in visitor shortlists. Keep existing labels stable.
const collectionData = {
  sarees: {
    title: 'Sarees',
    styles: {
      'Cotton saree': 'A breathable everyday option. Compare fabric weight and ask about the blouse piece.',
      'Silk saree': 'A dressier drape for celebrations. Look at the border, pallu and how the fabric folds.',
      'Printed saree': 'Explore florals, simple motifs or all-over prints. Pair with a plain blouse to highlight the print.',
      'Festive saree': 'Look for a woven or embellished border and use one accent colour to match your bangles.',
      'Chiffon saree': 'A sheer, fluid drape. Compare it with your blouse and petticoat colours in natural light.',
      'Georgette saree': 'A textured drape with soft movement. Check how the fabric holds pleats.',
      'Organza saree': 'A sheer fabric with a crisp finish. Ask about blouse lining and how the pleats sit.',
      'Linen saree': 'A textured option for daytime wear. Compare pure linen and blends for softness and drape.',
      'Art silk saree': 'A silk-look option. Ask about fibre composition, care instructions and border finish.',
      'Banarasi-style saree': 'Look for woven motifs and a richly detailed pallu. Ask about the weave and fibre composition.',
      'Tissue saree': 'Compare the sheen in daylight and discuss how to set crisp, even pleats.',
      'Half saree set': 'Explore coordinating skirt, blouse and drape colours. Bring a reference outfit for fitting.'
    }
  },
  dresses: {
    title: 'Dresses',
    styles: {
      'Everyday dress': 'Look for comfortable sleeves, a practical length and enough ease to sit and move.',
      'Occasion dress': 'Discuss lining, embellishments and the shoes you will wear before settling on length.',
      'Dress material': 'Bring a reference design and ask how much fabric it needs.',
      'Salwar suit material': 'Check whether the set includes fabric for the top, bottom and dupatta.',
      'Kurti': 'Compare straight and flared cuts. Check sleeve length and side slits while trying it on.',
      'Dupatta': 'Choose a colour that complements the outfit and a length that suits how you drape it.',
      'A-line kurti': 'A gently flared shape. Check shoulder fit and where the hem falls.',
      'Straight-cut suit': 'A clean silhouette that pairs well with trousers. Check ease at the hips.',
      'Anarkali-style suit': 'A flared silhouette for occasions. Discuss lining, hem length and ease of movement.',
      'Embroidered kurta set': 'Check the embroidery against the lining and compare coordinating bottom colours.',
      'Co-ord set': 'Check that the top and bottom both fit comfortably when sitting and walking.',
      'Palazzo set': 'Compare the width and length of the trousers while wearing your planned shoes.'
    }
  },
  bangles: {
    title: 'Bangles & Accessories',
    styles: {
      'Glass bangles': 'Compare colours in daylight and bring a bangle that fits to check size.',
      'Festive bangles': 'Pick up a colour from the saree border or dupatta trim.',
      'Matching accessories': 'Bring your outfit or a daylight photo to compare colours and finishes.',
      'Metal bangles': 'Compare thin stacking pieces with a wider statement bangle.',
      'Thread bangles': 'Use the thread colour to match embroidery or contrast with a plain outfit.',
      'Stonework bangles': 'Check the setting and inner finish, especially if you will wear them beside delicate fabric.',
      'Gold-tone kadas': 'A wider accent for a bangle stack. Compare the opening and inner diameter.',
      'Pearl-detail bangles': 'Try these with ivory or pastel fabrics and check that embellishments do not snag.',
      'Mixed bangle stack': 'Combine plain spacers with one accent piece. Check the full stack for comfort.'
    }
  },
  fabrics: {
    title: 'Dress Materials & Linings',
    styles: {
      'Cotton dress fabric': 'For everyday pieces, check opacity and ask whether the fabric should be prewashed before cutting.',
      'Rayon dress fabric': 'A softly draping option. Ask about shrinkage and the recommended wash method.',
      'Crepe dress fabric': 'A lightly textured option. Check the fabric against light to decide on lining.',
      'Printed dress material': 'Check the print direction and allow for matching motifs at visible seams.',
      'Embroidered dress material': 'Plan where the motifs should sit before cutting sleeves or the front panel.',
      'Block-print cotton': 'Check the placement and direction of motifs before cutting adjoining panels.',
      'Blouse lining fabric': 'Compare the lining and outer fabric together. Discuss colour, comfort and coverage.'
    }
  },
  dupattas: {
    title: 'Dupattas & Finishing Details',
    styles: {
      'Cotton dupatta': 'A practical choice for daytime outfits. Check width and length for your preferred drape.',
      'Chiffon dupatta': 'A light drape for dressier outfits. A narrow border can add definition.',
      'Organza dupatta': 'A crisp finishing layer. Check the edge treatment and how it sits at the shoulder.',
      'Embroidered dupatta': 'Pair detailed embroidery with a simpler outfit or pick up a single matching motif.',
      'Zari-border dupatta': 'Repeat a warm gold or silver tone from the border in your accessories.',
      'Contrast dupatta': 'Choose one colour from the outfit or use a contrasting colour to change the look.'
    }
  },
  stitching: {
    title: 'Stitching Services',
    styles: {
      'Saree blouse stitching': 'Bring the saree, blouse fabric and a reference blouse. Discuss neckline, sleeves and closure.',
      'Dress or suit stitching': 'Bring fabric and your preferred design. Confirm length, ease and lining.',
      'Alteration or fitting': 'Bring the garment and point out where the fit needs to change.',
      'Kurti stitching': 'Discuss hem length, sleeve style and side slits with your fabric in hand.',
      'Trouser hemming': 'Bring the shoes you plan to wear so the hem can be marked at the right height.',
      'Waist adjustment': 'Bring the garment for a fitting so the tailor can check the seam allowance.'
    }
  }
};


const featuredStyles = [
  { category: 'sarees', style: 'Organza saree', file: 'organza', alt: 'Ivory organza saree with pink floral embroidery', note: 'Sheer fabric with a crisp drape' },
  { category: 'dresses', style: 'Anarkali-style suit', file: 'anarkali', alt: 'Teal and maroon Anarkali suit with gold embroidery', note: 'Flared silhouette for occasions' },
  { category: 'bangles', style: 'Stonework bangles', file: 'stonework', alt: 'Burgundy stonework bangles and a gold-tone kada', note: 'Jewelled accents for festive outfits' },
  { category: 'fabrics', style: 'Block-print cotton', file: 'printed-cotton', alt: 'Folded indigo and rust block-print cotton beside plain lining', note: 'Printed fabric for custom stitching' },
  { category: 'dupattas', style: 'Embroidered dupatta', file: 'embroidered-dupatta', alt: 'Sheer pink dupatta with embroidered flowers', note: 'A light layer with floral detail' },
  { category: 'stitching', style: 'Saree blouse stitching', file: 'blouse-fitting', alt: 'Forest green blouse beside sewing tools', note: 'Choose your neckline, sleeves and fit' }
];

const productPrices = new Map();
for (const product of (globalThis.liveShopProducts ?? shopProducts)) {
  if (!Object.hasOwn(collectionData, product.category)) continue;
  Object.defineProperty(collectionData[product.category].styles, product.name, {
    value: product.description, enumerable: true, configurable: true, writable: true
  });
  productPrices.set(JSON.stringify([product.category, product.name]), product.price);
  featuredStyles.unshift({
    category: product.category, style: product.name, photo: product.photo, alt: product.name, note: product.description
  });
}
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
function productPrice(category, style) {
  const price = productPrices.get(JSON.stringify([category, style]));
  return price === undefined ? 'Price on request' : rupees.format(price);
}
