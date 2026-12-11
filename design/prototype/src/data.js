export const makers = [
  {
    id: 'meera',
    name: { en: 'Meera’s kitchen', hi: 'मीरा की रसोई' },
    craft: { en: 'Home baker', hi: 'घर की बेकरी' },
    cat: 'Bakes',
    walk: 4,
    from: 180,
    tile: '#EFE0C4',
    bio: {
      en: 'Sourdough, tea cakes, and festival boxes from Tower B.',
      hi: 'टावर बी से खट्टा आटा, चाय के केक और त्योहार के डिब्बे।',
    },
  },
  {
    id: 'farida',
    name: { en: 'Farida sweets', hi: 'फ़रीदा मिठाई' },
    craft: { en: 'Sweet maker', hi: 'मिठाई बनाने वाली' },
    cat: 'Sweets',
    walk: 6,
    from: 250,
    tile: '#F1E3CF',
    bio: {
      en: 'Small-batch barfi and soan papdi, cooked the night before.',
      hi: 'छोटी मात्रा में बर्फ़ी और सों पपड़ी, रात को बनाई हुई।',
    },
  },
  {
    id: 'anjali',
    name: { en: 'Anjali stitches', hi: 'अंजलि सिलाई' },
    craft: { en: 'Tailor', hi: 'दर्ज़िन' },
    cat: 'Stitching',
    walk: 3,
    from: 400,
    tile: '#E3E8DD',
    bio: {
      en: 'Blouse fittings and kurta alterations in 48 hours.',
      hi: 'ब्लाउज़ फ़िटिंग और कुर्ते की मरम्मत अड़तालीस घंटे में।',
    },
  },
  {
    id: 'noor',
    name: { en: 'Noor mehndi', hi: 'नूर मेहंदी' },
    craft: { en: 'Mehndi artist', hi: 'मेहंदी कलाकार' },
    cat: 'Mehndi',
    walk: 8,
    from: 800,
    tile: '#E8DCCB',
    bio: {
      en: 'Bridal and festival patterns, at your flat or the clubhouse.',
      hi: 'शादी और त्योहार की मेहंदी, आपके फ़्लैट या क्लबहाउस पर।',
    },
  },
];

export const opsQueue = [
  { id: 'q1', name: 'Kavita Rao', craft: 'Home baker', tower: 'C-12', status: 'Waiting' },
  { id: 'q2', name: 'Imran Sheikh', craft: 'Gift maker', tower: 'A-04', status: 'Waiting' },
  { id: 'q3', name: 'Sonal Jain', craft: 'Tailor', tower: 'B-19', status: 'New' },
];

export const opsOrders = [
  { id: 'AO-2041', buyer: 'Riya M.', maker: 'Meera’s kitchen', item: 'Plum cake × 2', status: 'Accepted' },
  { id: 'AO-2040', buyer: 'Dev P.', maker: 'Farida sweets', item: 'Kaju katli 500g', status: 'Paid' },
  { id: 'AO-2038', buyer: 'Aditi S.', maker: 'Noor mehndi', item: 'Festival hands', status: 'Waiting' },
];
