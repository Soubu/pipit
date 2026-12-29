// Everything Pipit says, in each language.
const WORDS = {
  en: {
    voice: ['en-US', 'en'],
    names: { person: ['person', 'people'], bicycle: ['bicycle', 'bicycles'], car: ['car', 'cars'], motorcycle: ['motorcycle', 'motorcycles'], bus: ['bus', 'buses'], train: ['train', 'trains'], truck: ['truck', 'trucks'], 'traffic light': ['traffic light', 'traffic lights'], 'fire hydrant': ['fire hydrant', 'fire hydrants'], 'stop sign': ['stop sign', 'stop signs'], 'parking meter': ['parking meter', 'parking meters'], bench: ['bench', 'benches'], cat: ['cat', 'cats'], dog: ['dog', 'dogs'], suitcase: ['suitcase', 'suitcases'], chair: ['chair', 'chairs'], couch: ['couch', 'couches'], 'potted plant': ['plant', 'plants'], 'dining table': ['table', 'tables'] },
    where: { left: 'on your left', ahead: 'ahead', right: 'on your right' },
    approaching: 'approaching', closer: 'getting closer', close: 'very close',
    metres: n => n === 1 ? '1 metre' : `${n} metres`,
    stop: 'Stop.',
    loading: 'Loading', running: 'Pipit is watching. A soft tick means I am working. Keep using your cane.', stopped: 'Pipit stopped',
    lost: "Camera lost. I can't see.", back: 'I can see again.', dark: "Too dark or covered. I can't see well.",
    nothing: "I don't recognise anything. That does not mean the path is clear.", none: 'No alerts yet',
    slow: 'This phone is slow, so alerts may come late.', finished: 'Video finished', pit: 'Possible hole ahead', pitFail: 'The pit detector did not load.',
    failed: "Pipit couldn't start.", needHttps: 'The camera needs a secure https link.', denied: 'Please allow the camera, then try again.',
    ui: { tagline: 'Your little lookout.', start: 'Start', around: "What's around me?", repeat: 'Repeat', stop: 'Stop', warning: 'Pipit misses things, including holes, steps and glass. Always use your cane or guide dog. Never use Pipit to decide when to cross a road.', langLabel: 'Language', talkLabel: 'How much to say', quiet: 'Only what is close or approaching', normal: 'Everything new', moreLabel: 'Testing tools', clipLabel: 'Test with a video instead of the camera', pitLabel: 'Pit detector link from Teachable Machine (experimental)', save: 'Download test log' }
  },
  ms: {
    voice: ['ms-MY', 'ms', 'id-ID', 'id'],
    names: { person: ['orang'], bicycle: ['basikal'], car: ['kereta'], motorcycle: ['motosikal'], bus: ['bas'], train: ['kereta api'], truck: ['lori'], 'traffic light': ['lampu isyarat'], 'fire hydrant': ['pili bomba'], 'stop sign': ['papan tanda berhenti'], 'parking meter': ['meter parkir'], bench: ['bangku'], cat: ['kucing'], dog: ['anjing'], suitcase: ['beg'], chair: ['kerusi'], couch: ['sofa'], 'potted plant': ['pasu bunga'], 'dining table': ['meja'] },
    where: { left: 'di kiri', ahead: 'di hadapan', right: 'di kanan' },
    approaching: 'menghampiri', closer: 'semakin dekat', close: 'sangat dekat',
    metres: n => `${n} meter`,
    stop: 'Berhenti.',
    loading: 'Memuatkan', running: 'Pipit sedang memerhati. Bunyi detik bermaksud saya berfungsi. Teruskan guna tongkat anda.', stopped: 'Pipit dihentikan',
    lost: 'Kamera terputus. Saya tidak nampak.', back: 'Saya nampak semula.', dark: 'Terlalu gelap atau terlindung. Saya tidak nampak dengan jelas.',
    nothing: 'Saya tidak mengenali apa-apa. Itu tidak bermaksud laluan selamat.', none: 'Belum ada amaran',
    slow: 'Telefon ini perlahan, jadi amaran mungkin lambat.', finished: 'Video tamat', pit: 'Mungkin ada lubang di hadapan', pitFail: 'Pengesan lubang gagal dimuatkan.',
    failed: 'Pipit tidak dapat dimulakan.', needHttps: 'Kamera memerlukan pautan https yang selamat.', denied: 'Sila benarkan kamera, kemudian cuba lagi.',
    ui: { tagline: 'Peninjau kecil anda.', start: 'Mula', around: 'Apa di sekeliling saya?', repeat: 'Ulang', stop: 'Berhenti', warning: 'Pipit boleh terlepas banyak perkara, termasuk lubang, tangga dan kaca. Sentiasa guna tongkat atau anjing pemandu. Jangan guna Pipit untuk menentukan bila hendak melintas jalan.', langLabel: 'Bahasa', talkLabel: 'Berapa banyak perlu disebut', quiet: 'Hanya yang dekat atau menghampiri', normal: 'Semua yang baharu', moreLabel: 'Alat ujian', clipLabel: 'Uji dengan video, bukan kamera', pitLabel: 'Pautan pengesan lubang Teachable Machine (percubaan)', save: 'Muat turun log ujian' }
  }
};
