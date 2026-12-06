/* =========================================================================
   TRAILHEAD INDIA — site configuration + trek catalogue
   -------------------------------------------------------------------------
   THIS IS THE ONLY FILE YOU NEED TO EDIT FOR CONTENT.

   1. Change the details inside SITE to your own.
   2. Replace the TREKS array with your own planned treks.
   Everything else (pages, filters, booking flow, WhatsApp messages) is
   generated from what is in here.
   ========================================================================= */

const SITE = {
  brand: "Trailhead",
  brandSuffix: "India",
  tagline: "Himalayan treks, led by hand.",
  lead: {
    name: "Arjun Mehra", // REPLACE with your name
    role: "Founder & Lead Trekker",
    line: "IFMGA-trained · 9 seasons in the Himalaya · Wilderness First Responder",
    photo: "", // optional: add an image path, e.g. "assets/img/lead.jpg"
  },
  // Numbers use country code + number, digits only, for WhatsApp.
  phone: "919876543210", // REPLACE with your number
  phoneDisplay: "+91 98765 43210",
  email: "hello@trailheadindia.in", // REPLACE
  instagram: "https://instagram.com/", // REPLACE
  base: "Manali, Himachal Pradesh",
  gst: "GSTIN 02XXXXX0000X1Z5", // REPLACE or set to ""
  // Free form backend (optional). Create a free form at formspree.io, paste the
  // endpoint below, and every booking + B2B enquiry is also emailed to you.
  // Leave empty to rely on WhatsApp / email only.
  formspreeEndpoint: "",
  // Online accounts (optional but recommended). Create a free Supabase project
  // at supabase.com, paste supabase/schema.sql into its SQL editor and run it,
  // then put the two values below. You can also set them from the admin panel
  // under Site → Details & contact. While these are empty the site still works:
  // bookings stay on the visitor's device and only your GitHub token opens the
  // admin panel.
  //
  // Use the PUBLISHABLE key (sb_publishable_… or the legacy anon key). It is
  // designed to be public and is protected by Row Level Security. Never put a
  // secret / service_role key in this file.
  auth: {
    url: "",       // e.g. https://abcdefghijkl.supabase.co
    anonKey: "",    // the publishable/anon key
  },
  currency: "₹",
  // Shown on the booking page.
  paymentNote:
    "A 25% advance confirms your seat. The balance is due 15 days before departure. UPI, bank transfer and cards accepted.",
};

const TREKS = [
  {
    id: "hampta-pass",
    name: "Hampta Pass",
    region: "Kullu",
    state: "Himachal Pradesh",
    days: 5,
    nights: 4,
    difficulty: "Moderate",
    maxAltitude: 4270,
    price: 12900,
    seatsTotal: 14,
    seatsLeft: 6,
    bestMonths: ["June", "July", "September"],
    // ISO dates. Each entry is a departure you are running.
    batches: ["2027-06-06", "2027-06-20", "2027-07-04", "2027-09-05", "2027-09-19"],
    image: "assets/img/hampta.jpg",
    tagline: "A green valley on one side, a cold desert on the other.",
    summary:
      "Five days across the Pir Panjal from the pine valleys of Kullu into the bare, wind-scoured moonscape of Lahaul. It is the shortest crossing that still feels like an expedition — river crossings, a boulder field, and one long day over the pass itself.",
    highlights: [
      "Cross from the green Kullu valley into rain-shadowed Lahaul",
      "Camp beside the Chandra river at Chatru",
      "The famous river crossing below Jwara",
      "Small groups — 14 trekkers maximum, two leads",
    ],
    itinerary: [
      { day: 1, title: "Manali to Jobra, trek to Chika", detail: "Drive 2 hrs to Jobra (2,900 m), then an easy 2 km walk through silver birch to camp." },
      { day: 2, title: "Chika to Balu Ka Ghera", detail: "9 km along the Rani river, past the boulder fields of Jwara. 4,100 m." },
      { day: 3, title: "Over Hampta Pass to Shea Goru", detail: "The big day. 5 hrs up to 4,270 m, then a steep scree descent into Lahaul." },
      { day: 4, title: "Shea Goru to Chatru", detail: "Short, dramatic walk down to the Chandra river. Optional drive to Chandratal." },
      { day: 5, title: "Chatru to Manali", detail: "Drive out over Rohtang Pass, back by evening." },
    ],
    includes: ["All meals from Day 1 lunch to Day 5 breakfast", "Twin-share tents, sleeping mats", "Certified trek leader + local guide + cook", "Manali transfers", "Forest permits", "Oximeter checks twice daily"],
    excludes: ["Travel to Manali", "Personal trekking gear", "Insurance", "Anything not listed in inclusions"],
    fitness: "You should be able to walk 10 km with a daypack and climb 8 flights of stairs without stopping.",
  },
  {
    id: "kedarkantha",
    name: "Kedarkantha",
    region: "Uttarkashi",
    state: "Uttarakhand",
    days: 6,
    nights: 5,
    difficulty: "Easy – Moderate",
    maxAltitude: 3810,
    price: 11500,
    seatsTotal: 16,
    seatsLeft: 9,
    bestMonths: ["December", "January", "February"],
    batches: ["2026-12-19", "2027-01-09", "2027-01-23", "2027-02-06", "2027-02-20"],
    image: "assets/img/kedarkantha.jpg",
    tagline: "The best first snow summit in India.",
    summary:
      "A winter summit that gives you everything — powder snow, a pine forest straight out of a storybook, and a 360° view of Swargarohini, Bandarpoonch and Black Peak from the top. The most beginner-friendly high point in Uttarakhand.",
    highlights: [
      "Summit a 3,810 m peak on snow",
      "Camps at Juda ka Talab and Sona",
      "Sunrise on Swargarohini from the summit ridge",
      "Warm dining tent every night — this is a comfortable winter trek",
    ],
    itinerary: [
      { day: 1, title: "Dehradun to Sankri", detail: "10 hr drive through Mussoorie and Purola. Homestay night at 1,950 m." },
      { day: 2, title: "Sankri to Juda ka Talab", detail: "4 km through deodar and maple to a frozen lake camp at 2,800 m." },
      { day: 3, title: "Juda ka Talab to Kedarkantha base", detail: "4 km of open meadow and snow, camp at 3,400 m." },
      { day: 4, title: "Summit and descend to Hargaon", detail: "Pre-dawn start, 3 hrs to the summit, then down to 2,700 m." },
      { day: 5, title: "Hargaon to Sankri", detail: "Easy forest walk out, celebration dinner at the homestay." },
      { day: 6, title: "Sankri to Dehradun", detail: "Drive back, arrive by 6 pm." },
    ],
    includes: ["All meals on trek", "Twin-share tents, down jackets and microspikes on loan", "Trek leader + guide + cook", "Dehradun transfers", "Permits", "Homestay on Day 1 and 5"],
    excludes: ["Travel to Dehradun", "Personal clothing", "Insurance", "Offloading of backpack"],
    fitness: "Comfortable walking 5–6 hours a day in snow. No prior Himalayan experience needed.",
  },
  {
    id: "valley-of-flowers",
    name: "Valley of Flowers",
    region: "Chamoli",
    state: "Uttarakhand",
    days: 6,
    nights: 5,
    difficulty: "Moderate",
    maxAltitude: 4329,
    price: 13900,
    seatsTotal: 12,
    seatsLeft: 4,
    bestMonths: ["July", "August"],
    batches: ["2027-07-11", "2027-07-25", "2027-08-08"],
    image: "assets/img/valley.jpg",
    tagline: "A UNESCO valley in full monsoon bloom.",
    summary:
      "Six days in the Bhyundar valley for the brahma kamal, blue poppy and cobra lily, finishing at Hemkund Sahib beside a glacial lake. Short walking days, big scenery, and the only trek here where the weather is the point.",
    highlights: [
      "The Valley of Flowers at peak bloom",
      "Hemkund Sahib and its glacial lake",
      "Govindghat to Ghangaria through the Pushpawati gorge",
      "Small group of 12 with a botanist's field notes",
    ],
    itinerary: [
      { day: 1, title: "Rishikesh to Govindghat", detail: "Long drive up the Alaknanda, past Devprayag and Joshimath. 1,820 m." },
      { day: 2, title: "Govindghat to Ghangaria", detail: "9 km walk up the gorge, or a shared helicopter if you prefer. 3,050 m." },
      { day: 3, title: "Valley of Flowers", detail: "Full day in the valley, 3.7 km in and out at an easy pace." },
      { day: 4, title: "Hemkund Sahib", detail: "6 km of stone steps to 4,329 m, and back down to Ghangaria." },
      { day: 5, title: "Ghangaria to Govindghat", detail: "Walk down, drive to Joshimath." },
      { day: 6, title: "Joshimath to Rishikesh", detail: "Drive back, arrive by evening." },
    ],
    includes: ["All meals on trek", "Twin-share tents and homestays", "Trek leader + local guide", "Rishikesh transfers", "Valley and Hemkund permits", "Poncho and rain cover"],
    excludes: ["Travel to Rishikesh", "Helicopter fare", "Personal gear", "Insurance"],
    fitness: "Steady walking with a light pack. Monsoon rain is guaranteed — bring the right jacket.",
  },
  {
    id: "goechala",
    name: "Goechala",
    region: "West Sikkim",
    state: "Sikkim",
    days: 10,
    nights: 9,
    difficulty: "Difficult",
    maxAltitude: 4600,
    price: 24500,
    seatsTotal: 10,
    seatsLeft: 3,
    bestMonths: ["April", "May", "October", "November"],
    batches: ["2027-04-10", "2027-04-24", "2027-10-09", "2027-10-23"],
    image: "assets/img/goechala.jpg",
    tagline: "The closest you can walk to Kanchenjunga.",
    summary:
      "Ten days in the Khangchendzonga National Park, from the rhododendron forests of Yuksom to the Goecha La viewpoint at 4,600 m. This is a serious trek — long days, cold nights, and the biggest mountain wall in India at the end of it.",
    highlights: [
      "Sunrise on Kanchenjunga from the Goecha La ridge",
      "Rhododendrons in bloom at Dzongri in April",
      "Samiti Lake and the Pandim glacier",
      "Rest day at Dzongri for acclimatisation",
    ],
    itinerary: [
      { day: 1, title: "Bagdogra / NJP to Yuksom", detail: "6 hr drive to the old capital. 1,780 m." },
      { day: 2, title: "Yuksom to Sachen", detail: "9 km through the park gate and forest. 2,200 m." },
      { day: 3, title: "Sachen to Tshoka", detail: "Steep climb through oak and rhododendron. 3,000 m." },
      { day: 4, title: "Tshoka to Dzongri", detail: "The hardest climb of the trek, 3,000 m to 4,020 m." },
      { day: 5, title: "Rest and acclimatisation at Dzongri", detail: "Short walk to Dzongri top for the Kanchenjunga panorama." },
      { day: 6, title: "Dzongri to Thansing", detail: "Down through the Prek Chu valley. 3,900 m." },
      { day: 7, title: "Thansing to Lamuney", detail: "Short walk to the last camp below Samiti Lake. 4,160 m." },
      { day: 8, title: "Goecha La and back to Thansing", detail: "Pre-dawn start for the viewpoint, descend the same day." },
      { day: 9, title: "Thansing to Tshoka", detail: "Long descent through the forest." },
      { day: 10, title: "Tshoka to Yuksom", detail: "Walk out and drive to Yuksom or Gangtok." },
    ],
    includes: ["All meals on trek", "Twin-share tents, sleeping bags rated −10°C", "Trek leader + Sikkimese guide + cook + porter support", "Khangchendzonga National Park permits", "Yuksom transfers from Bagdogra/NJP", "Satellite phone on the trail"],
    excludes: ["Travel to Bagdogra or NJP", "Sikkim inner line permit", "Personal gear", "Insurance", "Hotel in Gangtok"],
    fitness: "You must have done at least one 5-day Himalayan trek. Expect 7-hour days above 4,000 m.",
  },
  {
    id: "sandakphu",
    name: "Sandakphu",
    region: "Darjeeling",
    state: "West Bengal",
    days: 6,
    nights: 5,
    difficulty: "Moderate",
    maxAltitude: 3636,
    price: 15900,
    seatsTotal: 12,
    seatsLeft: 7,
    bestMonths: ["November", "December", "January", "February", "March"],
    batches: ["2027-01-16", "2027-02-13", "2027-03-13", "2027-11-07", "2027-12-05"],
    image: "assets/img/sandakphu.jpg",
    tagline: "Four of the five highest peaks on earth, in one line.",
    summary:
      "The Singalila ridge walk from Manebhanjan to Sandakphu, with Everest, Lhotse, Makalu and Kanchenjunga on the horizon. Tea-house trekking at its best — you sleep in lodges, eat hot momos, and walk a ridge that never stops paying out views.",
    highlights: [
      "Everest and Kanchenjunga visible from the same ridge",
      "Tea-house trekking — no camping required",
      "The Nepal–India border trail through Singalila National Park",
      "Land Rover ride down Kalipokhri if the weather turns",
    ],
    itinerary: [
      { day: 1, title: "NJP to Manebhanjan", detail: "3 hr drive to the trailhead. Lodge night at 1,950 m." },
      { day: 2, title: "Manebhanjan to Tumling", detail: "11 km through Singalila National Park. 2,970 m." },
      { day: 3, title: "Tumling to Kalipokhri", detail: "Ridge walk via Gairibas and the black lake. 3,180 m." },
      { day: 4, title: "Kalipokhri to Sandakphu", detail: "Steep pull to the highest point in West Bengal, 3,636 m." },
      { day: 5, title: "Sandakphu to Srikhola", detail: "Long descent through bamboo and rhododendron to 1,900 m." },
      { day: 6, title: "Srikhola to NJP", detail: "Drive out via Rimbick." },
    ],
    includes: ["All meals on trek", "Tea-house and lodge accommodation", "Trek leader + local guide", "NJP transfers", "Singalila National Park entry", "Porter for group gear"],
    excludes: ["Travel to NJP", "Land Rover fare on the descent", "Personal gear", "Insurance"],
    fitness: "Long but gentle days, 6–7 hours. Good for fit first-timers.",
  },
  {
    id: "brahmatal",
    name: "Brahmatal",
    region: "Chamoli",
    state: "Uttarakhand",
    days: 6,
    nights: 5,
    difficulty: "Easy – Moderate",
    maxAltitude: 3734,
    price: 12400,
    seatsTotal: 14,
    seatsLeft: 8,
    bestMonths: ["December", "January", "February", "March"],
    batches: ["2026-12-26", "2027-01-02", "2027-01-30", "2027-02-27", "2027-03-06"],
    image: "assets/img/brahmatal.jpg",
    tagline: "A frozen lake under Trishul and Nanda Ghunti.",
    summary:
      "Six winter days from Lohajung to a lake that freezes solid, with Mt Trishul filling the sky the whole way. The gentlest of the winter treks, and the one I recommend if you want snow without the summit push.",
    highlights: [
      "Camp beside the frozen Brahmatal lake",
      "Trishul and Nanda Ghunti from the Bekaltal ridge",
      "Oak and rhododendron forest all the way up",
      "Great first winter trek — short days, warm camps",
    ],
    itinerary: [
      { day: 1, title: "Rishikesh to Lohajung", detail: "9 hr drive via Devprayag and Mundoli. 2,300 m." },
      { day: 2, title: "Lohajung to Bekaltal", detail: "5 km climb through oak forest. 2,950 m." },
      { day: 3, title: "Bekaltal to Brahmatal", detail: "6 km along the ridge to the lake. 3,250 m." },
      { day: 4, title: "Brahmatal top and back to Lohajung", detail: "Optional 3,734 m viewpoint at dawn, then descend." },
      { day: 5, title: "Buffer and drive to Rishikesh", detail: "Weather buffer day, drive out." },
      { day: 6, title: "Rishikesh", detail: "Depart." },
    ],
    includes: ["All meals on trek", "Twin-share tents, sleeping bags", "Trek leader + guide + cook", "Rishikesh transfers", "Permits", "Homestay at Lohajung"],
    excludes: ["Travel to Rishikesh", "Personal gear", "Insurance"],
    fitness: "4–5 hours of walking a day. Suitable for beginners.",
  },
  {
    id: "roopkund",
    name: "Roopkund",
    region: "Chamoli",
    state: "Uttarakhand",
    days: 8,
    nights: 7,
    difficulty: "Difficult",
    maxAltitude: 5029,
    price: 18900,
    seatsTotal: 12,
    seatsLeft: 5,
    bestMonths: ["May", "June", "September", "October"],
    batches: ["2027-05-15", "2027-06-05", "2027-09-11", "2027-10-02"],
    image: "assets/img/roopkund.jpg",
    tagline: "A skeleton lake at 5,029 m.",
    summary:
      "Eight days to the high meadow of Bedni Bugyal and then the rock-strewn bowl of Roopkund, where human remains from the 9th century lie at the edge of a glacial lake. One of the great Indian treks, and not one to take lightly.",
    highlights: [
      "Bedni Bugyal — the finest meadow in Uttarakhand",
      "Cross the 5,029 m Roopkund ridge",
      "Trishul and Nanda Ghunti from Ali Bugyal",
      "Two acclimatisation days built into the schedule",
    ],
    itinerary: [
      { day: 1, title: "Rishikesh to Lohajung", detail: "Long drive up the Alaknanda. 2,300 m." },
      { day: 2, title: "Lohajung to Didna", detail: "8 km climb to a small forest village. 2,450 m." },
      { day: 3, title: "Didna to Ali Bugyal", detail: "Steep forest climb onto open meadow. 3,400 m." },
      { day: 4, title: "Ali Bugyal to Bedni Bugyal", detail: "Easy ridge walk to camp beside the lake. 3,540 m." },
      { day: 5, title: "Bedni to Bhagwabasa", detail: "Climb to the last camp at 4,100 m." },
      { day: 6, title: "Roopkund and back to Bedni", detail: "Pre-dawn start, 4 hrs of scree to 5,029 m, descend the same day." },
      { day: 7, title: "Bedni to Lohajung", detail: "Long descent through Wan village." },
      { day: 8, title: "Lohajung to Rishikesh", detail: "Drive back." },
    ],
    includes: ["All meals on trek", "Twin-share tents, sleeping bags rated −15°C", "Trek leader + guide + cook + porter support", "Rishikesh transfers", "Forest permits", "Oximeter and first-aid kit with oxygen cylinder"],
    excludes: ["Travel to Rishikesh", "Personal gear", "Insurance", "Offloading of backpack"],
    fitness: "Serious trek. Prior experience above 4,000 m strongly recommended.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "I had never slept in a tent before Hampta. Arjun checked our oxygen every night, taught us how to walk on scree, and somehow got all fourteen of us over the pass laughing.",
    name: "Priya Nair",
    detail: "Hampta Pass · Bengaluru",
  },
  {
    quote:
      "The itinerary said 10 days and he delivered 10 calm days. On Goechala that is a leadership skill, not luck. I have already booked Sandakphu with him.",
    name: "Devansh Rao",
    detail: "Goechala · Pune",
  },
  {
    quote:
      "We took 22 people from our company to Kedarkantha. Everything — permits, food, the homestay, the doctor he arranged — was handled before we asked. Best offsite we have run.",
    name: "Meera Sharma",
    detail: "Corporate group · Gurugram",
  },
];

const FAQS = [
  {
    q: "Do I need trekking experience?",
    a: "For Kedarkantha, Brahmatal and Sandakphu, no. If you can walk 5–6 hours with a light pack you are ready. Hampta and Valley of Flowers want some hill-walking fitness. Goechala and Roopkund ask for a previous Himalayan trek above 4,000 m.",
  },
  {
    q: "How small are the groups?",
    a: "10 to 16 trekkers, always with two leads on the trail. Corporate groups and private departures can be larger — up to 40 with additional staff.",
  },
  {
    q: "What happens if the weather turns?",
    a: "Every itinerary has a buffer day. If the pass or the ridge is unsafe, we change the route rather than push through. Nobody is ever charged for a decision we make about safety.",
  },
  {
    q: "How do I pay?",
    a: "A 25% advance on booking via UPI, bank transfer or card confirms your seat. The balance is due 15 days before departure. Full refund within 7 days of booking, 50% up to 21 days before, and no refund inside 14 days — though you may transfer your seat to a friend at any time.",
  },
  {
    q: "Can you handle a private or corporate departure?",
    a: "That is half of what we do. Tell us the dates and headcount on the B2B page and you will have a costed plan within 48 hours, with GST invoice, safety plan and insurance options.",
  },
  {
    q: "What is not included?",
    a: "Travel to the base town (Manali, Dehradun, Rishikesh, Bagdogra), personal clothing and gear, travel insurance, and anything not listed under inclusions on the trek page.",
  },
];
