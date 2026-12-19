/* =========================================================
   PROTEXIA — site content & product catalogue
   Edit this file to change products, specs and contact info.
   Real product media (optional, per product):
     image:   "assets/products/photo.jpg"  → card picture for products without a 3D model
     fit:     "cover"                      → photo fills the card (default: "contain", for cut-outs)
     gallery: [{ type: "image" | "video", src, poster, label, fit }]
              → shown on the product page; a "3D" tab is added when `model` is set
     badge:   text shown instead of the NIJ level (for non-armour products)
   ========================================================= */

window.PX_CONTACT = {
  phone: "+00 000 000 0000",
  email: "sales@your-domain.com",
  address: "Plot 00, Defence Industrial Area, Your City, Country",
  hours: "Mon – Sat · 09:00 – 18:00"
};

window.PX_COLORS = {
  olive:  { name: "Olive Drab",  hex: "#4b5528" },
  coyote: { name: "Coyote Tan",  hex: "#8a7352" },
  black:  { name: "Tactical Black", hex: "#1f2226" },
  navy:   { name: "Protexia Navy", hex: "#22325a" },
  ranger: { name: "Ranger Green", hex: "#3a4434" },
  grey:   { name: "Wolf Grey",   hex: "#5b6169" },
  white:  { name: "Stealth White", hex: "#c9ccd1" }
};

window.PX_THREATS = {
  "IIIA": ["9mm FMJ RN · 8.0 g @ 448 m/s", ".44 Magnum SJHP · 15.6 g @ 436 m/s", "Fragmentation (V50 per STANAG 2920)"],
  "III":  ["7.62×51 mm M80 Ball · 9.6 g @ 847 m/s", "7.62×39 mm MSC", "All Level IIIA threats"],
  "IV":   [".30-06 M2 AP · 10.8 g @ 878 m/s", "7.62×54R B32 API", "All Level III threats"]
};

/* Weight comparisons use typical market values for conventional products
   at the same protection level. They are indicative — confirm before publishing. */
window.PX_LIGHT = {
  // per-soldier kit used by the load calculator on the home page
  kit: [
    { id: "helmet", name: "High-cut helmet", ref: "px-h200", qty: 1, on: true },
    { id: "jacket", name: "Tactical jacket (soft armour)", ref: "px-j200", qty: 1, on: true },
    { id: "plates", name: "Level III plates, front + back", ref: "px-p100", qty: 2, on: true },
    { id: "shield", name: "Hand-held shield (entry teams)", ref: "px-s100", qty: 1, on: false }
  ],
  materials: [
    { name: "Steel armour", density: 7.85 },
    { name: "Alumina ceramic", density: 3.9 },
    { name: "Boron carbide", density: 2.52 },
    { name: "Aramid fibre", density: 1.44 },
    { name: "UHMWPE", density: 0.97, ours: true }
  ]
};

window.PX_CATEGORIES = [
  {
    id: "helmets",
    name: "Ballistic Helmets",
    short: "Helmets",
    num: "01",
    model: { type: "helmet", opts: { cut: "high" }, color: "olive" },
    blurb: "Aramid and UHMWPE composite shells moulded under high pressure — full-cut, high-cut and visor-equipped configurations with accessory rails and NVG shrouds."
  },
  {
    id: "body-armour",
    name: "Bullet Resistant Jackets",
    short: "Jackets",
    num: "02",
    model: { type: "vest", opts: { molle: true, pouches: true }, color: "ranger" },
    blurb: "Concealable and tactical bullet resistant jackets with soft armour inserts and pockets for hard plates. Modular MOLLE, quick-release and neck/groin protection."
  },
  {
    id: "shields",
    name: "Ballistic Shields",
    short: "Shields",
    num: "03",
    model: { type: "shield", opts: {}, color: "black" },
    blurb: "Hand-held and mobile ballistic shields with ballistic-glass viewports, integrated lights and ergonomic grips — built for entry teams and perimeter security."
  },
  {
    id: "panels",
    name: "Armour Panels",
    short: "Panels",
    num: "04",
    model: { type: "panel", opts: { kind: "ceramic" }, color: "black" },
    blurb: "Hard plates in polyethylene and ceramic, soft armour panels, and modular panels for vehicles, bunkers and structures."
  },
  {
    id: "logistics",
    name: "Defence Logistics",
    short: "Logistics",
    num: "05",
    model: null,
    blurb: "Foldable composite shipping containers for rapid deployment of stores, equipment and field infrastructure. Supplied to defence customers only."
  }
];

window.PX_PRODUCTS = [
  /* ---------------- HELMETS ---------------- */
  {
    id: "px-h100", code: "PX-H100", category: "helmets",
    wkg: 1.45, compare: { name: "Conventional PASGT-style helmet", kg: 1.8 },
    name: "Full-Cut Ballistic Helmet",
    tagline: "Full-coverage combat helmet for infantry.",
    model: { type: "helmet", opts: { cut: "full" } },
    colors: ["olive", "coyote", "black", "navy"],
    level: "IIIA", weight: "1.45 kg", material: "Aramid composite",
    description: "A full-cut combat helmet that covers the temples and ears. The shell is pressed from layers of aramid fabric bonded with thermoset resin, and has a 4-point retention harness and a removable comfort pad system for long missions.",
    features: ["Full-cut ear & temple coverage", "4-point quick-adjust retention", "Moisture-wicking comfort pads", "Anti-glare matte coating", "Sizes M · L · XL"],
    specs: { "Protection level": "NIJ 0101.06 Level IIIA", "Shell material": "Aramid composite", "Weight (size L)": "1.45 kg", "V50 (1.1 g FSP)": "≥ 650 m/s", "Back-face deformation": "< 25 mm", "Operating temp": "-30 °C to +70 °C" }
  },
  {
    id: "px-h200", code: "PX-H200", category: "helmets",
    wkg: 1.15, compare: { name: "Typical aramid high-cut helmet", kg: 1.45 },
    name: "High-Cut Tactical Helmet",
    tagline: "Rail-equipped high-cut helmet, NVG ready.",
    image: "assets/products/helmet-high-cut.webp",
    gallery: [
      { type: "image", src: "assets/products/helmet-high-cut.webp", label: "Helmet", fit: "cutout" },
      { type: "image", src: "assets/products/helmet-nvg.webp", label: "With NVG", fit: "cutout" }
    ],
    model: { type: "helmet", opts: { cut: "high", webbing: true } },
    colors: ["coyote", "olive", "black", "ranger"],
    level: "IIIA", weight: "1.15 kg", material: "UHMWPE",
    description: "A high-cut ballistic helmet in Coyote Tan with a UHMWPE shell, which weighs less than aramid for the same protection. The raised cut above the ears leaves room for communication headsets. Moulded side accessory rails take lights, cameras and counterweights, and the front mount accepts a standard NVG mount and night-vision monocular or binocular. A 4-point harness with chin cup and quick-release buckle keeps the helmet stable during movement.",
    features: ["High-cut profile for headset integration", "Moulded side accessory rails (both sides)", "Front NVG mount interface, shroud bolt-on", "4-point retention with chin cup and quick-release buckle", "Padded comfort liner, removable and washable", "Shown with optional NVG mount and monocular (sold separately)"],
    specs: { "Protection level": "NIJ 0101.06 Level IIIA", "Shell material": "UHMWPE", "Shell colour": "Coyote Tan (Olive, Black, Ranger Green on order)", "Weight (size L)": "1.15 kg", "V50 (1.1 g FSP)": "≥ 680 m/s", "Back-face deformation": "< 20 mm", "Retention": "4-point harness, chin cup, quick-release", "Accessories": "Side rails · NVG mount · Loop panels" }
  },
  {
    id: "px-h300", code: "PX-H300", category: "helmets",
    wkg: 2.1, compare: { name: "Typical visor helmet", kg: 2.6 },
    name: "Ballistic Helmet with Visor",
    tagline: "Face protection for checkpoint and urban operations.",
    model: { type: "helmet", opts: { cut: "full", visor: true } },
    colors: ["black", "navy", "olive"],
    level: "IIIA", weight: "2.10 kg", material: "Aramid + PC visor",
    description: "A full-cut aramid helmet with a hinged ballistic polycarbonate visor that protects the face. The visor locks in the raised or lowered position and is treated against fogging and scratches.",
    features: ["Hinged ballistic face visor", "Anti-fog / anti-scratch coating", "Lock-up / lock-down visor detents", "Neck protector compatible", "Full-cut aramid shell"],
    specs: { "Shell protection": "NIJ Level IIIA", "Visor protection": "Level IIA (9 mm)", "Weight (with visor)": "2.10 kg", "Visor thickness": "22 mm", "Field of view": "> 160° horizontal", "Shell material": "Aramid composite" }
  },

  /* ---------------- BODY ARMOUR ---------------- */
  {
    id: "px-j100", code: "PX-J100", category: "body-armour",
    wkg: 2.4, compare: { name: "Typical IIIA concealable jacket", kg: 3 },
    name: "Concealable Bullet Resistant Jacket",
    tagline: "Slim jacket that can be worn under a uniform.",
    image: "assets/products/vest-concealable-card.jpg", fit: "cover",
    gallery: [{ type: "image", src: "assets/products/vest-concealable.jpg", label: "Front", fit: "contain" }],
    model: { type: "vest", opts: { concealable: true } },
    colors: ["white", "black", "navy", "grey"],
    level: "IIIA", weight: "2.4 kg", material: "Aramid / UD-PE soft armour",
    description: "A low-profile anti-ballistic jacket that is worn under a uniform or civilian clothing, for VIP protection and intelligence duties. The white carrier stays invisible under a shirt. Hook-and-loop shoulder straps and double elastic side straps adjust the fit, and the soft armour panels are flexible, breathable and anatomically shaped so they can be worn all day.",
    features: ["Wear under uniform or civilian clothes", "Hook-and-loop adjustable shoulder straps", "Double elastic side straps for a close fit", "Breathable, removable and washable carrier", "Trauma pad pocket"],
    specs: { "Protection level": "NIJ 0101.06 Level IIIA", "Coverage area": "0.52 m² (front + back)", "Weight (size L)": "2.4 kg", "Panel thickness": "8 mm", "Sizes": "S – 3XL, custom", "Carrier fabric": "Coolmax mesh" }
  },
  {
    id: "px-j200", code: "PX-J200", category: "body-armour",
    wkg: 4.9, compare: { name: "Typical tactical IIIA jacket", kg: 6.5 },
    name: "Tactical Bullet Resistant Jacket",
    tagline: "Full-protection jacket with collar and groin guard.",
    model: { type: "vest", opts: { molle: true, pouches: true, collar: true, groin: true } },
    colors: ["olive", "ranger", "coyote", "black"],
    level: "IIIA / IV", weight: "4.9 kg (soft) · 8.2 kg (with plates)", material: "Aramid + ceramic ICW plates",
    description: "A complete jacket for front-line infantry. It has soft armour on all sides, a neck collar and a groin guard. Pockets at the front and back hold Level III or IV hard plates, and MOLLE webbing carries pouches for each mission.",
    features: ["360° soft armour coverage", "Detachable collar & groin protector", "Front / back hard plate pockets", "Full MOLLE / PALS webbing", "Quick-release single pull cord"],
    specs: { "Soft armour": "NIJ Level IIIA", "With plates": "NIJ Level III / IV", "Coverage area": "0.75 m²", "Weight (soft only)": "4.9 kg", "Plate size": "250 × 300 mm", "Release": "Single-pull quick release" }
  },
  {
    id: "px-c300", code: "PX-C300", category: "body-armour",
    wkg: 1.3, compare: { name: "Typical plate carrier", kg: 1.8 },
    name: "Tactical Plate Carrier",
    tagline: "Mission-ready carrier with magazine pouches.",
    image: "assets/products/plate-carrier-card.jpg", fit: "cover",
    gallery: [{ type: "image", src: "assets/products/plate-carrier.jpg", label: "Front", fit: "contain" }],
    model: { type: "vest", opts: { molle: true, pouches: true, loop: true, sidePouches: true } },
    colors: ["olive", "coyote", "ranger", "black"],
    level: "III / IV", weight: "1.3 kg (empty)", material: "500D Cordura",
    description: "A tactical plate carrier in Olive made from 500D Cordura. It holds SAPI-pattern hard plates front and back. The front has a large hook-and-loop panel for ID and unit patches above rows of MOLLE webbing, and it is supplied with two double rifle-magazine pouches and side utility pouches, so the carrier is ready for a mission straight out of the box.",
    features: ["Front hook-and-loop panel for ID / unit patches", "Full MOLLE / PALS webbing front and sides", "2 × double rifle-magazine pouches included", "Side utility and admin pouches", "Adjustable padded shoulder straps", "Cummerbund with side plate pockets"],
    specs: { "Accepts plates": "SAPI M / L, 250 × 300 mm", "Protection": "Level III / IV (with plates)", "Empty weight": "1.3 kg (without pouches)", "Fabric": "500D Cordura, IR-treated", "Pouches supplied": "2 × double magazine, side utility", "Sizes": "M · L · XL", "Side plates": "150 × 200 mm" }
  },

  /* ---------------- SHIELDS ---------------- */
  {
    id: "px-s100", code: "PX-S100", category: "shields",
    wkg: 7.8, compare: { name: "Typical IIIA hand-held shield", kg: 10 },
    name: "Hand-Held Ballistic Shield",
    tagline: "Light IIIA shield for entry teams.",
    model: { type: "shield", opts: {} },
    colors: ["black", "navy", "olive"],
    level: "IIIA", weight: "7.8 kg", material: "UHMWPE + ballistic glass",
    description: "A light hand-held shield for room entry and VIP protection. It has a curved UHMWPE body, a ballistic glass viewport, a rubber edge guard and a mount for an LED light.",
    features: ["Ballistic glass viewport", "Integrated LED light mount", "Ambidextrous padded handle", "Rubber edge protection", "Curved deflecting profile"],
    specs: { "Protection level": "NIJ 0108.01 Level IIIA", "Size": "500 × 900 mm", "Weight": "7.8 kg", "Viewport": "250 × 80 mm", "Material": "UHMWPE composite", "Light": "LED, 1000 lm" }
  },
  {
    id: "px-s200", code: "PX-S200", category: "shields",
    wkg: 16.5, compare: { name: "Typical Level III shield", kg: 22 },
    name: "Rifle-Rated Ballistic Shield",
    tagline: "Level III shield that stops rifle rounds.",
    model: { type: "shield", opts: { rifle: true } },
    colors: ["olive", "black", "coyote"],
    level: "III", weight: "16.5 kg", material: "Ceramic / UHMWPE hybrid",
    description: "A larger shield that stops 7.62 mm rifle rounds. The strike face is ceramic backed with UHMWPE, and it has a wider viewport and an arm cuff that spreads the weight when it is held for long periods.",
    features: ["Stops 7.62×51 mm M80 ball", "Wide-view ballistic viewport", "Forearm cuff + handle", "Ceramic hybrid strike face", "Stand-off rubber edge"],
    specs: { "Protection level": "NIJ Level III", "Size": "550 × 1000 mm", "Weight": "16.5 kg", "Viewport": "300 × 100 mm", "Material": "Al₂O₃ ceramic + UHMWPE", "Multi-hit": "6 shots" }
  },
  {
    id: "px-s300", code: "PX-S300", category: "shields",
    wkg: 68, compare: { name: "Typical Level IV mobile shield", kg: 90 },
    name: "Mobile Ballistic Shield",
    tagline: "Wheeled cover for advancing teams.",
    model: { type: "shield", opts: { mobile: true } },
    colors: ["olive", "black", "grey"],
    level: "IV", weight: "68 kg", material: "Steel frame + ceramic armour",
    description: "A wheeled Level IV barrier that gives cover to several people while they move forward. It has two ballistic viewports and puncture-proof wheels, and its frame folds for transport.",
    features: ["Protects 2–3 operators", "Dual ballistic viewports", "Puncture-proof all-terrain wheels", "Folding frame for transport", "Firing port option"],
    specs: { "Protection level": "NIJ Level IV", "Size": "800 × 1350 mm", "Weight": "68 kg", "Viewports": "2 × 280 × 90 mm", "Wheels": "Solid PU, 250 mm", "Material": "Steel + ceramic hybrid" }
  },
  {
    id: "px-s400", code: "PX-S400", category: "shields",
    name: "Smart Ballistic Shield",
    tagline: "Thermal and HD vision built into the shield.",
    image: "assets/products/smart-shield-card.jpg", fit: "cover",
    gallery: [
      { type: "image", src: "assets/products/smart-shield.jpg", label: "Smart display" },
      { type: "image", src: "assets/products/shield-panel.jpg", label: "Shield body" }
    ],
    model: { type: "shield", opts: { smart: true } },
    colors: ["black"],
    level: "III", weight: "On request", material: "Composite + electronics",
    description: "A body-profile ballistic shield with a built-in surveillance display. Instead of a glass viewport, two side-mounted cameras with LED illuminators feed a sealed screen at the top of the shield, so the operator sees what is ahead without exposing their head. The display shows a thermal view and an HD day/night view side by side, with compass heading, target marker and status readouts. Shoulder cut-outs let the operator aim past the shield edge.",
    features: ["Split-screen thermal + HD vision display", "Twin side cameras with LED illuminators", "Compass heading and target marker overlay", "Photo and video capture for evidence", "Shoulder cut-outs for weapon and viewing", "6-point rear mounting for handle and arm brace"],
    specs: { "Protection level": "NIJ Level III", "Display": "Sealed wide-format screen, top-mounted", "Imaging": "Thermal + HD day/night, side by side", "Thermal scale": "−20 °C to +60 °C", "Cameras": "2 × side-mounted, with LED light", "On-screen data": "Compass · battery · Wi-Fi · temperature", "Recording": "Photo / video", "Weight": "On request" }
  },

  /* ---------------- PANELS ---------------- */
  {
    id: "px-p100", code: "PX-P100", category: "panels",
    wkg: 1.25, compare: { name: "Steel Level III plate", kg: 3.8 },
    name: "Hard Armour Plate · Level III",
    tagline: "Light polyethylene plate that stops rifle rounds.",
    model: { type: "panel", opts: { kind: "hard" } },
    colors: ["black", "olive", "coyote"],
    level: "III", weight: "1.25 kg", material: "UHMWPE",
    description: "A multi-curve hard plate made entirely from UHMWPE. It floats in water and stops 7.62×51 mm M80 ball, and can be worn on its own (stand-alone) or with soft armour behind it (ICW).",
    features: ["Multi-curve ergonomic profile", "Stand-alone & ICW rated", "Shooter's cut SAPI pattern", "Water-resistant cover", "Positive buoyancy"],
    specs: { "Protection level": "NIJ 0101.06 Level III", "Size": "250 × 300 mm (SAPI M)", "Weight": "1.25 kg", "Thickness": "25 mm", "Material": "UHMWPE", "Multi-hit": "6 shots" }
  },
  {
    id: "px-p200", code: "PX-P200", category: "panels",
    wkg: 2.6, compare: { name: "Alumina ceramic Level IV plate", kg: 3.4 },
    name: "Ceramic Armour Plate · Level IV",
    image: "assets/products/hero-plate.webp",
    tagline: "Ceramic plate that stops armour-piercing rounds.",
    model: { type: "panel", opts: { kind: "ceramic" } },
    colors: ["black", "olive", "coyote"],
    level: "IV", weight: "2.6 kg", material: "Boron carbide / SiC + UHMWPE",
    description: "A ceramic hard plate with a boron carbide (or SiC) strike face and a UHMWPE backer. The ceramic breaks up armour-piercing cores and the backer catches the fragments. Rated against .30-06 M2 AP.",
    features: ["B₄C / SiC monolithic strike face", "UHMWPE spall-catching backer", "Edge-protected cover", "Multi-curve SAPI cut", "ICW & stand-alone variants"],
    specs: { "Protection level": "NIJ 0101.06 Level IV", "Size": "250 × 300 mm", "Weight": "2.6 kg", "Thickness": "22 mm", "Strike face": "Boron carbide", "Backer": "UHMWPE" }
  },
  {
    id: "px-p300", code: "PX-P300", category: "panels",
    wkg: 0.9, compare: { name: "Typical aramid IIIA panel", kg: 1.2 },
    name: "Soft Armour Panel · Level IIIA",
    tagline: "Flexible insert for jackets and carriers.",
    model: { type: "panel", opts: { kind: "soft" } },
    colors: ["white", "black", "grey"],
    level: "IIIA", weight: "0.9 kg", material: "UD aramid / PE laminate",
    description: "Flexible soft armour inserts made from unidirectional aramid and PE laminates, stitched in a quilted pattern. They slip into our jackets and carriers, and can be made to your size.",
    features: ["Flexible quilted construction", "Water-repellent sealed cover", "Custom shapes and sizes", "Trauma reduction layer", "Low back-face deformation"],
    specs: { "Protection level": "NIJ 0101.06 Level IIIA", "Areal density": "4.8 kg/m²", "Weight (front L)": "0.9 kg", "Thickness": "7 mm", "Material": "UD aramid / PE", "Cover": "Sealed nylon" }
  },
  {
    id: "px-p400", code: "PX-P400", category: "panels",
    wkg: 38, compare: { name: "Steel armour, same protection", kg: 60 },
    name: "Vehicle & Structure Armour Panel",
    tagline: "Bolt-on armour for vehicles, bunkers and posts.",
    model: { type: "panel", opts: { kind: "vehicle" } },
    colors: ["olive", "grey", "coyote"],
    level: "IV / STANAG 2", weight: "38 kg/m²", material: "Ceramic tile + steel / PE",
    description: "Modular bolt-on panels for adding armour to patrol vehicles, sentry posts and bunkers. A layer of hexagonal ceramic tiles sits in front of a steel or polyethylene backing, so a damaged tile can be replaced without replacing the whole panel.",
    features: ["Hex ceramic tile strike face", "Steel or PE backing options", "Bolt-on modular mounting", "Replaceable damaged tiles", "Custom cut to vehicle profile"],
    specs: { "Protection": "STANAG 4569 Level 2 / NIJ IV", "Areal density": "38 kg/m²", "Panel size": "Custom (max 1200 × 800 mm)", "Thickness": "32 mm", "Strike face": "Al₂O₃ hex tiles", "Mounting": "M10 bolt pattern" }
  },

  /* ---------------- DEFENCE LOGISTICS ---------------- */
  {
    id: "px-fc20", code: "PX-FC20", category: "logistics",
    name: "20 ft Foldable Shipping Container",
    tagline: "GFRP composite walls. Unfolds and locks in 5–10 minutes.",
    image: "assets/products/foldable-container-card.jpg", fit: "cover",
    gallery: [
      { type: "video", src: "assets/products/foldable-container.mp4", poster: "assets/products/foldable-container.jpg", label: "Video" },
      { type: "image", src: "assets/products/foldable-container-specs.jpg", label: "Dimensions", fit: "contain" },
      { type: "image", src: "assets/products/foldable-container.jpg", label: "Exterior", fit: "contain" }
    ],
    model: null,
    colors: [],
    level: null, badge: "DEFENCE ONLY",
    weight: "2,800–3,200 kg (tare)", material: "GFRP composite walls",
    kv: [["Size", "20 ft"], ["Deploy", "5–10 min"], ["Payload", "30 t"]],
    description: "A 20 ft shipping container with glass-fibre reinforced polymer (GFRP) composite walls and an internal folding frame. Folded flat, it takes a fraction of the space of a standard container for transport and storage, and returns more empty containers per truck, ship or aircraft load. In the field it unfolds and locks in 5–10 minutes, with full-height double doors and the same external dimensions as an ISO 20 ft container, so it fits existing handling equipment. Supplied for defence use only.",
    features: ["Folds flat for transport and storage", "Unfold / lock deployment in 5–10 minutes", "GFRP composite walls: corrosion-free, non-rusting", "Internal X-braced folding frame", "Full-height double cargo doors with locking bars", "Standard 20 ft footprint for existing handling equipment"],
    specs: {
      "External (L × W × H)": "6058 × 2438 × 2591 mm (20 ft × 8 ft × 8 ft 6 in)",
      "Internal (L × W × H)": "5898 × 2270 × 2350 mm",
      "Internal volume": "≈ 31.5 m³",
      "Tare weight (approx.)": "2,800 – 3,200 kg",
      "Gross weight (max.)": "33,200 kg",
      "Payload capacity": "Up to 30,000 kg",
      "Wall material": "GFRP composite",
      "Deployment time": "5 – 10 minutes (unfold / lock)",
      "Availability": "Defence customers only"
    }
  }
];
