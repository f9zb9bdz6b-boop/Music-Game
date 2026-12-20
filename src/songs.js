// Curated Bollywood hits from the 2000s & 2010s (2000–2019).
// Audio previews and high-resolution cover art are fetched live from the iTunes Search API.

export const STAGES = [
  { duration: 0.1, label: '0.1s', points: 1000 },
  { duration: 0.5, label: '0.5s', points: 750 },
  { duration: 2, label: '2s', points: 500 },
  { duration: 8, label: '8s', points: 250 },
  { duration: 15, label: '15s', points: 100 },
];

export const SONGS = [
  // 2000–2004
  { id: 'kaho-naa-pyaar-hai', title: 'Kaho Naa Pyaar Hai', movie: 'Kaho Naa... Pyaar Hai', artist: 'Udit Narayan, Alka Yagnik', year: 2000 },
  { id: 'chand-sifarish', title: 'Chand Sifarish', movie: 'Fanaa', artist: 'Shaan, Kailash Kher', year: 2006 },
  { id: 'bole-chudiyan', title: 'Bole Chudiyan', movie: 'Kabhi Khushi Kabhie Gham', artist: 'Kavita Krishnamurthy, Alka Yagnik, Sonu Nigam', year: 2001 },
  { id: 'suraj-hua-maddham', title: 'Suraj Hua Maddham', movie: 'Kabhi Khushi Kabhie Gham', artist: 'Sonu Nigam, Alka Yagnik', year: 2001 },
  { id: 'dil-chahta-hai', title: 'Dil Chahta Hai', movie: 'Dil Chahta Hai', artist: 'Shankar Mahadevan', year: 2001 },
  { id: 'koi-kahe-kehta-rahe', title: 'Koi Kahe Kehta Rahe', movie: 'Dil Chahta Hai', artist: 'Shankar Mahadevan, Shaan, KK', year: 2001 },
  { id: 'mitwa-lagaan', title: 'Mitwa', movie: 'Lagaan', artist: 'Udit Narayan, Alka Yagnik, Sukhwinder Singh', year: 2001 },
  { id: 'saathiya-title', title: 'Saathiya', movie: 'Saathiya', artist: 'Sonu Nigam', year: 2002 },
  { id: 'dola-re-dola', title: 'Dola Re Dola', movie: 'Devdas', artist: 'Kavita Krishnamurthy, Shreya Ghoshal, KK', year: 2002 },
  { id: 'kal-ho-naa-ho', title: 'Kal Ho Naa Ho', movie: 'Kal Ho Naa Ho', artist: 'Sonu Nigam', year: 2003 },
  { id: 'mahi-ve', title: 'Mahi Ve', movie: 'Kal Ho Naa Ho', artist: 'Sadhana Sargam, Udit Narayan, Sonu Nigam', year: 2003 },
  { id: 'it-s-the-time-to-disco', title: "It's The Time To Disco", movie: 'Kal Ho Naa Ho', artist: 'KK, Shaan, Loy Mendonsa, Vasundhara Das', year: 2003 },
  { id: 'tera-chehra', title: 'Tera Chehra', movie: 'Tera Chehra', artist: 'Adnan Sami', year: 2002 },
  { id: 'main-hoon-na', title: 'Main Hoon Na', movie: 'Main Hoon Na', artist: 'Sonu Nigam, Shreya Ghoshal', year: 2004 },
  { id: 'tumse-milke-dil-ka', title: 'Tumse Milke Dil Ka', movie: 'Main Hoon Na', artist: 'Sonu Nigam, Sabri Brothers', year: 2004 },
  { id: 'hum-tum', title: 'Hum Tum', movie: 'Hum Tum', artist: 'Babul Supriyo, Alka Yagnik', year: 2004 },
  { id: 'tere-liye-veer-zaara', title: 'Tere Liye', movie: 'Veer-Zaara', artist: 'Lata Mangeshkar, Roop Kumar Rathod', year: 2004 },
  { id: 'main-yahaan-hoon', title: 'Main Yahaan Hoon', movie: 'Veer-Zaara', artist: 'Udit Narayan', year: 2004 },
  { id: 'yeh-jo-des-hai-tera', title: 'Yeh Jo Des Hai Tera', movie: 'Swades', artist: 'A.R. Rahman', year: 2004 },
  { id: 'dhoom-machale', title: 'Dhoom Machale', movie: 'Dhoom', artist: 'Sunidhi Chauhan', year: 2004 },
  { id: 'bheege-hont-tere', title: 'Bheege Hont Tere', movie: 'Murder', artist: 'Kunal Ganjawala', year: 2004 },

  // 2005–2009
  { id: 'kajra-re', title: 'Kajra Re', movie: 'Bunty Aur Babli', artist: 'Alisha Chinai, Shankar Mahadevan, Javed Ali', year: 2005 },
  { id: 'dus-bahane', title: 'Dus Bahane', movie: 'Dus', artist: 'KK, Shaan', year: 2005 },
  { id: 'aashiq-banaya-aapne', title: 'Aashiq Banaya Aapne', movie: 'Aashiq Banaya Aapne', artist: 'Himesh Reshammiya, Shreya Ghoshal', year: 2005 },
  { id: 'woh-lamhe', title: 'Woh Lamhe Woh Baatein', movie: 'Zeher', artist: 'Atif Aslam', year: 2005 },
  { id: 'rang-de-basanti', title: 'Rang De Basanti', movie: 'Rang De Basanti', artist: 'Daler Mehndi, Chitra', year: 2006 },
  { id: 'roobaroo', title: 'Roobaroo', movie: 'Rang De Basanti', artist: 'A.R. Rahman, Naresh Iyer', year: 2006 },
  { id: 'mitwa-kank', title: 'Mitwa', movie: 'Kabhi Alvida Naa Kehna', artist: 'Shafqat Amanat Ali, Shankar Mahadevan, Caralisa', year: 2006 },
  { id: 'kabhi-alvida-naa-kehna', title: 'Kabhi Alvida Naa Kehna', movie: 'Kabhi Alvida Naa Kehna', artist: 'Sonu Nigam, Alka Yagnik', year: 2006 },
  { id: 'aaj-ki-raat-don', title: 'Aaj Ki Raat', movie: 'Don', artist: 'Alisha Chinai, Mahalakshmi Iyer, Sonu Nigam', year: 2006 },
  { id: 'crazy-kiya-re', title: 'Crazy Kiya Re', movie: 'Dhoom 2', artist: 'Sunidhi Chauhan', year: 2006 },
  { id: 'tere-bina-guru', title: 'Tere Bina', movie: 'Guru', artist: 'A.R. Rahman, Chinmayi', year: 2007 },
  { id: 'barso-re', title: 'Barso Re', movie: 'Guru', artist: 'Shreya Ghoshal, Uday Mazumdar', year: 2007 },
  { id: 'tum-se-hi', title: 'Tum Se Hi', movie: 'Jab We Met', artist: 'Mohit Chauhan', year: 2007 },
  { id: 'mauja-hi-mauja', title: 'Mauja Hi Mauja', movie: 'Jab We Met', artist: 'Mika Singh', year: 2007 },
  { id: 'nagada-nagada', title: 'Nagada Nagada', movie: 'Jab We Met', artist: 'Sonu Nigam, Javed Ali', year: 2007 },
  { id: 'ajab-si', title: 'Aankhon Mein Teri', movie: 'Om Shanti Om', artist: 'KK', year: 2007 },
  { id: 'dastaan-e-om-shanti-om', title: 'Dard-e-Disco', movie: 'Om Shanti Om', artist: 'Sukhwinder Singh', year: 2007 },
  { id: 'taare-zameen-par', title: 'Maa', movie: 'Taare Zameen Par', artist: 'Shankar Mahadevan', year: 2007 },
  { id: 'in-dino', title: 'In Dino', movie: 'Life in a... Metro', artist: 'Soham', year: 2007 },
  { id: 'tera-hone-laga-hoon', title: 'Tera Hone Laga Hoon', movie: 'Ajab Prem Ki Ghazab Kahani', artist: 'Atif Aslam, Alisha Chinai', year: 2009 },
  { id: 'tu-jaane-na', title: 'Tu Jaane Na', movie: 'Ajab Prem Ki Ghazab Kahani', artist: 'Atif Aslam', year: 2009 },
  { id: 'kabhi-kabhi-aditi', title: 'Kabhi Kabhi Aditi', movie: 'Jaane Tu... Ya Jaane Na', artist: 'Rashid Ali', year: 2008 },
  { id: 'pappu-cant-dance', title: "Pappu Can't Dance", movie: 'Jaane Tu... Ya Jaane Na', artist: 'Benny Dayal, Anupama', year: 2008 },
  { id: 'zara-sa', title: 'Zara Sa', movie: 'Jannat', artist: 'KK', year: 2008 },
  { id: 'khuda-jaane', title: 'Khuda Jaane', movie: 'Bachna Ae Haseeno', artist: 'KK, Shilpa Rao', year: 2008 },
  { id: 'jashn-e-bahaaraa', title: 'Jashn-e-Bahaaraa', movie: 'Jodhaa Akbar', artist: 'Javed Ali', year: 2008 },
  { id: 'masakali', title: 'Masakali', movie: 'Delhi-6', artist: 'Mohit Chauhan', year: 2009 },
  { id: 'iktara', title: 'Iktara', movie: 'Wake Up Sid', artist: 'Kavita Seth, Amitabh Bhattacharya', year: 2009 },
  { id: 'all-izz-well', title: 'Aal Izz Well', movie: '3 Idiots', artist: 'Sonu Nigam, Shaan, Swanand Kirkire', year: 2009 },
  { id: 'zoobi-doobi', title: 'Zoobi Doobi', movie: '3 Idiots', artist: 'Sonu Nigam, Shreya Ghoshal', year: 2009 },
  { id: 'guzarish', title: 'Guzarish', movie: 'Ghajini', artist: 'Javed Ali, Sonu Nigam', year: 2008 },

  // 2010–2014
  { id: 'pee-loon', title: 'Pee Loon', movie: 'Once Upon a Time in Mumbaai', artist: 'Mohit Chauhan', year: 2010 },
  { id: 'tum-jo-aaye', title: 'Tum Jo Aaye', movie: 'Once Upon a Time in Mumbaai', artist: 'Rahat Fateh Ali Khan, Tulsi Kumar', year: 2010 },
  { id: 'munni-badnaam', title: 'Munni Badnaam', movie: 'Dabangg', artist: 'Mamta Sharma, Aishwarya', year: 2010 },
  { id: 'tere-mast-mast-do-nain', title: 'Tere Mast Mast Do Nain', movie: 'Dabangg', artist: 'Rahat Fateh Ali Khan', year: 2010 },
  { id: 'sheila-ki-jawani', title: 'Sheila Ki Jawani', movie: 'Tees Maar Khan', artist: 'Sunidhi Chauhan, Vishal Dadlani', year: 2010 },
  { id: 'senorita-znmd', title: 'Senorita', movie: 'Zindagi Na Milegi Dobara', artist: 'Farhan Akhtar, Hrithik Roshan, Abhay Deol', year: 2011 },
  { id: 'sadda-haq', title: 'Sadda Haq', movie: 'Rockstar', artist: 'Mohit Chauhan', year: 2011 },
  { id: 'kun-faya-kun', title: 'Kun Faya Kun', movie: 'Rockstar', artist: 'A.R. Rahman, Javed Ali, Mohit Chauhan', year: 2011 },
  { id: 'tum-ho', title: 'Tum Ho', movie: 'Rockstar', artist: 'Mohit Chauhan, Suzanne D’Mello', year: 2011 },
  { id: 'chammak-challo', title: 'Chammak Challo', movie: 'Ra.One', artist: 'Akon, Hamsika Iyer', year: 2011 },
  { id: 'raabta', title: 'Raabta', movie: 'Agent Vinod', artist: 'Arijit Singh', year: 2012 },
  { id: 'tum-hi-ho', title: 'Tum Hi Ho', movie: 'Aashiqui 2', artist: 'Arijit Singh', year: 2013 },
  { id: 'sunn-raha-hai', title: 'Sunn Raha Hai', movie: 'Aashiqui 2', artist: 'Ankit Tiwari', year: 2013 },
  { id: 'badtameez-dil', title: 'Badtameez Dil', movie: 'Yeh Jawaani Hai Deewani', artist: 'Benny Dayal, Shefali Alvares', year: 2013 },
  { id: 'balam-pichkari', title: 'Balam Pichkari', movie: 'Yeh Jawaani Hai Deewani', artist: 'Vishal Dadlani, Shalmali Kholgade', year: 2013 },
  { id: 'kabira', title: 'Kabira', movie: 'Yeh Jawaani Hai Deewani', artist: 'Tochi Raina, Rekha Bhardwaj', year: 2013 },
  { id: 'illahi', title: 'Ilahi', movie: 'Yeh Jawaani Hai Deewani', artist: 'Arijit Singh', year: 2013 },
  { id: 'lungi-dance', title: 'Lungi Dance', movie: 'Chennai Express', artist: 'Yo Yo Honey Singh', year: 2013 },
  { id: 'galliyan', title: 'Galliyan', movie: 'Ek Villain', artist: 'Ankit Tiwari', year: 2014 },
  { id: 'london-thumakda', title: 'London Thumakda', movie: 'Queen', artist: 'Labh Janjua, Sonu Kakkar, Neha Kakkar', year: 2014 },
  { id: 'samjhawan', title: 'Samjhawan', movie: 'Humpty Sharma Ki Dulhania', artist: 'Arijit Singh, Shreya Ghoshal', year: 2014 },

  // 2015–2019
  { id: 'agar-tum-saath-ho', title: 'Agar Tum Saath Ho', movie: 'Tamasha', artist: 'Alka Yagnik, Arijit Singh', year: 2015 },
  { id: 'gerua', title: 'Gerua', movie: 'Dilwale', artist: 'Arijit Singh, Antara Mitra', year: 2015 },
  { id: 'deewani-mastani', title: 'Deewani Mastani', movie: 'Bajirao Mastani', artist: 'Shreya Ghoshal', year: 2015 },
  { id: 'malhari', title: 'Malhari', movie: 'Bajirao Mastani', artist: 'Vishal Dadlani', year: 2015 },
  { id: 'channa-mereya', title: 'Channa Mereya', movie: 'Ae Dil Hai Mushkil', artist: 'Arijit Singh', year: 2016 },
  { id: 'ae-dil-hai-mushkil', title: 'Ae Dil Hai Mushkil', movie: 'Ae Dil Hai Mushkil', artist: 'Arijit Singh', year: 2016 },
  { id: 'kar-gayi-chull', title: 'Kar Gayi Chull', movie: 'Kapoor & Sons', artist: 'Badshah, Fazilpuria, Sukriti Kakar, Neha Kakkar', year: 2016 },
  { id: 'kala-chashma', title: 'Kala Chashma', movie: 'Baar Baar Dekho', artist: 'Amar Arshi, Badshah, Neha Kakkar', year: 2016 },
  { id: 'nashe-si-chadh-gayi', title: 'Nashe Si Chadh Gayi', movie: 'Befikre', artist: 'Arijit Singh', year: 2016 },
  { id: 'bom-diggy-diggy', title: 'Bom Diggy Diggy', movie: 'Sonu Ke Titu Ki Sweety', artist: 'Zack Knight, Jasmin Walia', year: 2018 },
  { id: 'dilbar', title: 'Dilbar', movie: 'Satyameva Jayate', artist: 'Neha Kakkar, Dhvani Bhanushali', year: 2018 },
  { id: 'ghungroo', title: 'Ghungroo', movie: 'War', artist: 'Arijit Singh, Shilpa Rao', year: 2019 },
  { id: 'apna-time-aayega', title: 'Apna Time Aayega', movie: 'Gully Boy', artist: 'Ranveer Singh', year: 2019 },
  { id: 'bekhayali', title: 'Bekhayali', movie: 'Kabir Singh', artist: 'Sachet Tandon', year: 2019 },
  { id: 'tujhe-kitna-chahne-lage', title: 'Tujhe Kitna Chahne Lage', movie: 'Kabir Singh', artist: 'Arijit Singh', year: 2019 },
  { id: 'kesari-teri-mitti', title: 'Teri Mitti', movie: 'Kesari', artist: 'B Praak', year: 2019 },
  { id: 'shayad', title: 'Shayad', movie: 'Love Aaj Kal', artist: 'Arijit Singh', year: 2020 },
  { id: 'zaalima', title: 'Zaalima', movie: 'Raees', artist: 'Arijit Singh, Harshdeep Kaur', year: 2017 },
  { id: 'hawayein', title: 'Hawayein', movie: 'Jab Harry Met Sejal', artist: 'Arijit Singh', year: 2017 },
  { id: 'naina-dangal', title: 'Naina', movie: 'Dangal', artist: 'Arijit Singh', year: 2016 },
  { id: 'zinda-bhaag-milkha', title: 'Zinda', movie: 'Bhaag Milkha Bhaag', artist: 'Siddharth Mahadevan', year: 2013 },
];

// Exclude 2020 entry to keep strictly within 2000–2019
export const CATALOG = SONGS.filter((song) => song.year >= 2000 && song.year <= 2019);

export function getSongById(id) {
  return CATALOG.find((s) => s.id === id) || null;
}

export function pickRandomSongIds(count) {
  const pool = [...CATALOG];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length)).map((s) => s.id);
}

export function searchCatalog(query, excludedIds = new Set()) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return CATALOG.filter((s) => !excludedIds.has(s.id)).slice(0, 8);
  }
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  return CATALOG.filter((song) => {
    if (excludedIds.has(song.id)) return false;
    const haystack = `${song.title} ${song.movie} ${song.artist} ${song.year}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  }).slice(0, 8);
}
