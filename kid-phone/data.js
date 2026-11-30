// ── Dữ liệu mẫu: danh bạ, tin nhắn, kho tìm kiếm, bài hát, hình nền ──
'use strict';

const WALLS = [
  'linear-gradient(160deg,#ff9a8b 0%,#ff6a88 45%,#a259ff 100%)',
  'linear-gradient(160deg,#4facfe 0%,#00c6fb 40%,#43e97b 100%)',
  'linear-gradient(170deg,#1e3c72 0%,#2a5298 50%,#6dd5ed 100%)',
  'linear-gradient(160deg,#f6d365 0%,#fda085 100%)',
  'radial-gradient(circle at 30% 20%,#ffd1ff 0%,#fad0c4 35%,#a1c4fd 100%)',
  'linear-gradient(160deg,#0f2027 0%,#203a43 50%,#2c5364 100%)',
  'linear-gradient(160deg,#a8e063 0%,#56ab2f 100%)',
  'linear-gradient(200deg,#ff758c 0%,#ff7eb3 50%,#ffd86f 100%)',
];

// tên hiển thị của liên hệ (mẫu có 2 thứ tiếng, liên hệ tự thêm là chuỗi)
const tx = (v) => (v && typeof v === 'object' ? L(v.vi, v.en) : v || '');

const DEFAULT_CONTACTS = [
  { id: 'mom', name: { vi: 'Mẹ', en: 'Mom' }, num: '0912 345 678', emoji: '👩', color: '#ff7aa2', fav: true, pitch: 1.25, me: { vi: 'mẹ', en: 'Mom' },
    greet: { vi: ['A lô, mẹ đây! Con yêu của mẹ đấy à?', 'A lô con ơi, mẹ nghe đây!'], en: ['Hello sweetie, it\'s Mom!', 'Hi honey, Mom is here!'] } },
  { id: 'dad', name: { vi: 'Bố', en: 'Dad' }, num: '0987 654 321', emoji: '👨', color: '#4a90e2', fav: true, pitch: 0.75, me: { vi: 'bố', en: 'Dad' },
    greet: { vi: ['A lô, bố nghe đây con!', 'Chào con trai, con gái của bố!'], en: ['Hello buddy, Dad here!', 'Hi kiddo, it\'s Dad!'] } },
  { id: 'gma', name: { vi: 'Bà', en: 'Grandma' }, num: '0903 111 222', emoji: '👵', color: '#b07cff', fav: true, pitch: 1.35, rate: 0.85, me: { vi: 'bà', en: 'Grandma' },
    greet: { vi: ['A lô, cháu của bà đấy à? Bà nhớ cháu quá!', 'Bà đây cháu ơi!'], en: ['Hello my dear, Grandma misses you!', 'Grandma here, sweetie!'] } },
  { id: 'gpa', name: { vi: 'Ông', en: 'Grandpa' }, num: '0903 333 444', emoji: '👴', color: '#7d8b99', fav: true, pitch: 0.65, rate: 0.85, me: { vi: 'ông', en: 'Grandpa' },
    greet: { vi: ['A lô, ông đây! Cháu ngoan của ông đấy à?', 'Ông nghe đây cháu!'], en: ['Hello there, Grandpa here!', 'Hi little one, it\'s Grandpa!'] } },
  { id: 'teacher', name: { vi: 'Cô Giáo', en: 'Teacher' }, num: '0938 555 666', emoji: '👩‍🏫', color: '#20bf6b', pitch: 1.15, me: { vi: 'cô', en: 'your teacher' },
    greet: { vi: ['A lô, cô giáo đây! Hôm nay con có ngoan không?'], en: ['Hello, it\'s your teacher! Have you been good today?'] } },
  { id: 'friend', name: { vi: 'Bạn Na', en: 'Friend Mia' }, num: '0977 888 999', emoji: '👧', color: '#ffb142', pitch: 1.6, rate: 1.1, me: { vi: 'tớ', en: 'me' },
    greet: { vi: ['A lô, tớ đây! Cậu có muốn chơi trốn tìm không?'], en: ['Hi, it\'s me! Do you want to play hide and seek?'] } },
  { id: 'doctor', name: { vi: 'Bác Sĩ', en: 'Doctor' }, num: '0909 123 123', emoji: '🧑‍⚕️', color: '#00a8ff', pitch: 0.9, me: { vi: 'bác', en: 'the doctor' },
    greet: { vi: ['Xin chào, bác sĩ đây. Nhớ rửa tay và đánh răng mỗi ngày nhé!'], en: ['Hello, this is the doctor. Remember to wash your hands and brush your teeth!'] } },
  { id: 'santa', name: { vi: 'Ông Già Tuyết', en: 'Santa' }, num: '0800 2512', emoji: '🎅', color: '#e84118', pitch: 0.6, rate: 0.9, me: { vi: 'ông', en: 'Santa' },
    greet: { vi: ['Hô hô hô! Ông già tuyết đây! Con có ngoan không nào?'], en: ['Ho ho ho! Santa here! Have you been good this year?'] } },
];

// câu nói tiếp trong lúc gọi
const CALL_TALK = {
  vi: ['Hôm nay con đi học có vui không?', 'Con đã ăn cơm chưa?', 'Con nhớ uống nhiều nước nhé!', 'Ôi, con giỏi quá!', 'Thế à? Kể tiếp đi con!', 'Ha ha ha, vui quá!', 'Con có yêu {me} không?', 'Con nhớ ngoan nhé!', 'Ừ, {me} nghe rồi!', 'Hát cho {me} nghe một bài đi!'],
  en: ['Did you have fun today?', 'Have you eaten yet?', 'Remember to drink some water!', 'Wow, you are so smart!', 'Really? Tell me more!', 'Ha ha ha, that is funny!', 'Do you love me?', 'Be good, okay?', 'Yes, I hear you!', 'Can you sing me a song?'],
};
const CALL_BYE = { vi: 'Thôi, {me} chào con nhé. Thơm con một cái! Moa!', en: 'Okay, bye bye sweetie. Big hug!' };

const EMERGENCY = {
  113: { vi: 'Công An', en: 'Police', e: '👮' },
  114: { vi: 'Cứu Hoả', en: 'Fire Department', e: '🚒' },
  115: { vi: 'Cấp Cứu', en: 'Ambulance', e: '🚑' },
  911: { vi: 'Khẩn Cấp', en: 'Emergency', e: '🚨' },
};

const DEFAULT_CHATS = () => ({
  mom: [{ me: false, t: { vi: 'Con ăn cơm chưa? 🍚', en: 'Have you eaten yet? 🍚' }, at: Date.now() - 3600e3 }],
  dad: [{ me: false, t: { vi: 'Chiều bố đón con nhé! 🚗', en: 'I\'ll pick you up this afternoon! 🚗' }, at: Date.now() - 7200e3 }],
  gma: [{ me: false, t: { vi: 'Cuối tuần về chơi với bà nhé 🥰', en: 'Come visit Grandma this weekend 🥰' }, at: Date.now() - 86400e3 }],
  teacher: [{ me: false, t: { vi: 'Mai nhớ mang bút màu nhé! 🖍️', en: 'Don\'t forget your crayons tomorrow! 🖍️' }, at: Date.now() - 2 * 86400e3 }],
  friend: [{ me: false, t: { vi: 'Chơi trốn tìm không? 🙈', en: 'Wanna play hide and seek? 🙈' }, at: Date.now() - 3 * 86400e3 }],
});

// trả lời tự động theo từ khoá (đã bỏ dấu)
const REPLIES = [
  { k: ['chao', 'alo', 'hello', 'hi ', 'hey', 'xin chao'], vi: ['Chào con yêu! 😘', 'Chào con nhé! 👋'], en: ['Hi sweetie! 😘', 'Hello there! 👋'] },
  { k: ['yeu', 'thuong', 'love', 'nho', 'miss'], vi: ['{Me} cũng yêu con nhiều lắm ❤️', '{Me} thương con nhất trên đời 🥰'], en: ['Love you too! ❤️', 'I love you so much 🥰'] },
  { k: ['an', 'doi', 'com', 'eat', 'hungry', 'food'], vi: ['Để {me} nấu món con thích nhé 🍜', 'Ăn ngoan rồi mới mau lớn nhé 🍚'], en: ['I\'ll cook your favorite food 🍜', 'Eat well so you grow big and strong 🍚'] },
  { k: ['ve', 'home', 'come'], vi: ['{Me} sắp về rồi! 🏃', 'Đợi {me} chút xíu nhé 🏠'], en: ['I\'ll be home soon! 🏃', 'Wait for me a little bit 🏠'] },
  { k: ['choi', 'play', 'game'], vi: ['Chơi ngoan nhé con 🧸', 'Chơi vui vẻ nha! 🎈'], en: ['Have fun playing 🧸', 'Play nicely! 🎈'] },
  { k: ['ngu', 'sleep', 'buon ngu', 'night'], vi: ['Chúc con ngủ ngon 🌙', 'Ngủ ngoan mơ đẹp nhé 😴'], en: ['Good night sweetie 🌙', 'Sweet dreams 😴'] },
  { k: ['khoc', 'buon', 'sad', 'cry', 'dau'], vi: ['Thương con, {me} ôm con nào 🤗', 'Không sao đâu con, có {me} đây 🤗'], en: ['Aww, big hug 🤗', 'It\'s okay, I\'m here 🤗'] },
  { k: ['cam on', 'thank'], vi: ['Con ngoan quá! 👍', 'Không có gì con ơi 😊'], en: ['You\'re so polite! 👍', 'You\'re welcome 😊'] },
];
const REPLY_Q = { vi: ['Ừ, đúng rồi đó con! 👍', 'Để {me} nghĩ đã nhé 🤔', 'Có chứ! 😄', 'Con hỏi hay quá! 🌟'], en: ['Yes, that\'s right! 👍', 'Let me think 🤔', 'Of course! 😄', 'Great question! 🌟'] };
const REPLY_ANY = { vi: ['Giỏi quá! 🌟', 'Ồ, thật à? 😮', '{Me} biết rồi 😊', 'Hi hi 😆', 'Con ngoan lắm 💖', 'Tuyệt vời! 🎉', '👍👍', '😘😘😘'], en: ['Great job! 🌟', 'Oh really? 😮', 'Got it 😊', 'Hehe 😆', 'You\'re so sweet 💖', 'Awesome! 🎉', '👍👍', '😘😘😘'] };

// ── kho tìm kiếm ──
// k: từ khoá (không dấu), e: hình, vi/en: tên, fv/fe: điều thú vị, c: nhóm
const KNOW = [
  // động vật
  { c: 'animal', e: '🐱', vi: 'Con mèo', en: 'Cat', k: 'meo cat kitty', fv: 'Mèo kêu meo meo. Mèo ngủ tới 16 tiếng mỗi ngày và rất thích bắt chuột.', fe: 'Cats say meow. They sleep up to 16 hours a day and love chasing mice.', s: '🐈 🐾 🧶 🐭' },
  { c: 'animal', e: '🐶', vi: 'Con chó', en: 'Dog', k: 'cho cun dog puppy', fv: 'Chó kêu gâu gâu. Chó có cái mũi rất thính và là người bạn trung thành.', fe: 'Dogs say woof woof. They have an amazing nose and are loyal friends.', s: '🐕 🦴 🐾 🐩' },
  { c: 'animal', e: '🐘', vi: 'Con voi', en: 'Elephant', k: 'voi elephant', fv: 'Voi là con vật trên cạn to nhất. Voi dùng vòi để uống nước và cầm đồ ăn.', fe: 'Elephants are the biggest land animals. They use their trunk to drink and grab food.', s: '🐘 🌿 💧 🥜' },
  { c: 'animal', e: '🦁', vi: 'Con sư tử', en: 'Lion', k: 'su tu lion', fv: 'Sư tử được gọi là chúa sơn lâm. Sư tử đực có bờm rất oai.', fe: 'The lion is called the king of the jungle. Male lions have a big mane.', s: '🦁 🌾 ☀️ 🐾' },
  { c: 'animal', e: '🐯', vi: 'Con hổ', en: 'Tiger', k: 'ho cop tiger', fv: 'Hổ có bộ lông vằn sọc. Hổ bơi rất giỏi.', fe: 'Tigers have stripes. They are great swimmers.', s: '🐅 🌳 💦 🐾' },
  { c: 'animal', e: '🐵', vi: 'Con khỉ', en: 'Monkey', k: 'khi monkey', fv: 'Khỉ leo trèo rất giỏi và thích ăn chuối.', fe: 'Monkeys are great climbers and love bananas.', s: '🐒 🍌 🌴 🙈' },
  { c: 'animal', e: '🐰', vi: 'Con thỏ', en: 'Rabbit', k: 'tho rabbit bunny', fv: 'Thỏ có đôi tai dài, nhảy rất xa và thích ăn cà rốt.', fe: 'Rabbits have long ears, hop far and love carrots.', s: '🐇 🥕 🌼 🐾' },
  { c: 'animal', e: '🐻', vi: 'Con gấu', en: 'Bear', k: 'gau bear', fv: 'Gấu rất thích ăn mật ong. Mùa đông gấu ngủ một giấc thật dài.', fe: 'Bears love honey. In winter they take a very long sleep.', s: '🐻 🍯 🌲 🐟' },
  { c: 'animal', e: '🐼', vi: 'Gấu trúc', en: 'Panda', k: 'gau truc panda', fv: 'Gấu trúc ăn tre cả ngày. Gấu trúc có lông đen trắng.', fe: 'Pandas eat bamboo all day. They are black and white.', s: '🐼 🎋 🌿 🖤' },
  { c: 'animal', e: '🦒', vi: 'Hươu cao cổ', en: 'Giraffe', k: 'huou cao co giraffe', fv: 'Hươu cao cổ là con vật cao nhất thế giới, cổ dài để ăn lá trên cây cao.', fe: 'Giraffes are the tallest animals, their long necks reach high leaves.', s: '🦒 🌳 🍃 ☀️' },
  { c: 'animal', e: '🐮', vi: 'Con bò', en: 'Cow', k: 'bo cow', fv: 'Bò kêu ò ò và cho chúng ta sữa để uống.', fe: 'Cows say moo and give us milk.', s: '🐄 🥛 🌾 🧀' },
  { c: 'animal', e: '🐷', vi: 'Con lợn', en: 'Pig', k: 'lon heo pig', fv: 'Lợn kêu ụt ịt. Lợn rất thông minh và thích lăn trong bùn.', fe: 'Pigs say oink. They are smart and love rolling in mud.', s: '🐖 🐽 🌽 💩' },
  { c: 'animal', e: '🐔', vi: 'Con gà', en: 'Chicken', k: 'ga chicken hen', fv: 'Gà trống gáy ò ó o mỗi sáng. Gà mái đẻ trứng.', fe: 'Roosters crow every morning. Hens lay eggs.', s: '🐓 🐣 🥚 🌽' },
  { c: 'animal', e: '🦆', vi: 'Con vịt', en: 'Duck', k: 'vit duck', fv: 'Vịt kêu cạp cạp và bơi rất giỏi.', fe: 'Ducks say quack and are good swimmers.', s: '🦆 💧 🐥 🌊' },
  { c: 'animal', e: '🐟', vi: 'Con cá', en: 'Fish', k: 'ca fish', fv: 'Cá sống dưới nước và thở bằng mang.', fe: 'Fish live in water and breathe with gills.', s: '🐠 🐡 🌊 🫧' },
  { c: 'animal', e: '🐬', vi: 'Cá heo', en: 'Dolphin', k: 'ca heo dolphin', fv: 'Cá heo rất thông minh, thích nhảy lên khỏi mặt nước.', fe: 'Dolphins are very smart and love to jump out of the water.', s: '🐬 🌊 🐳 💙' },
  { c: 'animal', e: '🐳', vi: 'Cá voi', en: 'Whale', k: 'ca voi whale', fv: 'Cá voi xanh là con vật to nhất trên Trái Đất.', fe: 'The blue whale is the biggest animal on Earth.', s: '🐳 🐋 🌊 💦' },
  { c: 'animal', e: '🦋', vi: 'Con bướm', en: 'Butterfly', k: 'buom butterfly', fv: 'Bướm lúc nhỏ là con sâu, sau đó làm kén rồi hoá thành bướm.', fe: 'Butterflies start as caterpillars, then make a cocoon.', s: '🦋 🐛 🌸 🌼' },
  { c: 'animal', e: '🐝', vi: 'Con ong', en: 'Bee', k: 'ong bee', fv: 'Ong hút mật hoa và làm ra mật ong.', fe: 'Bees collect nectar from flowers and make honey.', s: '🐝 🍯 🌻 🌸' },
  { c: 'animal', e: '🦖', vi: 'Khủng long', en: 'Dinosaur', k: 'khung long dinosaur dino', fv: 'Khủng long sống từ rất rất lâu trước đây. Bây giờ không còn nữa.', fe: 'Dinosaurs lived a very long time ago. They are gone now.', s: '🦖 🦕 🌋 🥚' },
  { c: 'animal', e: '🐧', vi: 'Chim cánh cụt', en: 'Penguin', k: 'chim canh cut penguin', fv: 'Chim cánh cụt không bay được nhưng bơi rất giỏi, sống ở nơi băng giá.', fe: 'Penguins cannot fly but swim very well. They live where it is icy.', s: '🐧 🧊 ❄️ 🐟' },
  { c: 'animal', e: '🐸', vi: 'Con ếch', en: 'Frog', k: 'ech frog', fv: 'Ếch kêu ộp ộp và nhảy rất xa. Lúc nhỏ ếch là nòng nọc.', fe: 'Frogs say ribbit and jump far. Baby frogs are tadpoles.', s: '🐸 🪷 💧 🦟' },
  // trái cây, đồ ăn
  { c: 'fruit', e: '🍎', vi: 'Quả táo', en: 'Apple', k: 'tao apple', fv: 'Táo có màu đỏ hoặc xanh, ăn giòn và ngọt.', fe: 'Apples can be red or green. They are crunchy and sweet.', s: '🍎 🍏 🥧 🌳' },
  { c: 'fruit', e: '🍌', vi: 'Quả chuối', en: 'Banana', k: 'chuoi banana', fv: 'Chuối màu vàng, mềm và ngọt. Khỉ rất thích chuối.', fe: 'Bananas are yellow, soft and sweet. Monkeys love them.', s: '🍌 🐒 🌴 💛' },
  { c: 'fruit', e: '🍉', vi: 'Dưa hấu', en: 'Watermelon', k: 'dua hau watermelon', fv: 'Dưa hấu vỏ xanh, ruột đỏ, có rất nhiều nước, ăn mùa hè rất mát.', fe: 'Watermelons are green outside, red inside and full of water.', s: '🍉 ☀️ 💧 🏖️' },
  { c: 'fruit', e: '🍊', vi: 'Quả cam', en: 'Orange', k: 'cam orange', fv: 'Cam có nhiều vitamin C giúp chúng ta khoẻ mạnh.', fe: 'Oranges have lots of vitamin C to keep us healthy.', s: '🍊 🧃 🌳 🧡' },
  { c: 'fruit', e: '🍓', vi: 'Quả dâu tây', en: 'Strawberry', k: 'dau tay strawberry', fv: 'Dâu tây màu đỏ, có hạt nhỏ li ti bên ngoài.', fe: 'Strawberries are red with tiny seeds on the outside.', s: '🍓 🍰 🥛 ❤️' },
  { c: 'fruit', e: '🍇', vi: 'Quả nho', en: 'Grapes', k: 'nho grape', fv: 'Nho mọc thành chùm, có màu tím hoặc xanh.', fe: 'Grapes grow in bunches. They can be purple or green.', s: '🍇 🍃 💜 🧃' },
  { c: 'fruit', e: '🥭', vi: 'Quả xoài', en: 'Mango', k: 'xoai mango', fv: 'Xoài chín màu vàng, thơm và rất ngọt.', fe: 'Ripe mangoes are yellow, fragrant and very sweet.', s: '🥭 🌳 ☀️ 💛' },
  { c: 'fruit', e: '🍍', vi: 'Quả dứa', en: 'Pineapple', k: 'dua thom khom pineapple', fv: 'Dứa có vỏ gai và một chùm lá trên đầu.', fe: 'Pineapples have spiky skin and leaves on top.', s: '🍍 🌴 ☀️ 🍹' },
  { c: 'fruit', e: '🥕', vi: 'Cà rốt', en: 'Carrot', k: 'ca rot carrot', fv: 'Cà rốt màu cam, tốt cho mắt. Thỏ rất thích ăn.', fe: 'Carrots are orange and good for your eyes. Rabbits love them.', s: '🥕 🐰 🥗 🧡' },
  { c: 'fruit', e: '🍦', vi: 'Kem', en: 'Ice cream', k: 'kem ice cream', fv: 'Kem lạnh và ngọt. Ăn kem vừa phải thôi nhé!', fe: 'Ice cream is cold and sweet. Don\'t eat too much!', s: '🍦 🍨 🍧 ❄️' },
  { c: 'fruit', e: '🍕', vi: 'Bánh pizza', en: 'Pizza', k: 'pizza banh', fv: 'Pizza là bánh tròn có phô mai và sốt cà chua.', fe: 'Pizza is a round bread with cheese and tomato sauce.', s: '🍕 🧀 🍅 🫓' },
  { c: 'fruit', e: '🍜', vi: 'Phở', en: 'Pho noodle soup', k: 'pho noodle bun mi', fv: 'Phở là món ăn nổi tiếng của Việt Nam, có bánh phở và nước dùng thơm.', fe: 'Pho is a famous Vietnamese noodle soup.', s: '🍜 🥢 🌿 🇻🇳' },
  // xe cộ
  { c: 'car', e: '🚗', vi: 'Ô tô', en: 'Car', k: 'o to xe hoi car', fv: 'Ô tô có 4 bánh. Ngồi ô tô nhớ thắt dây an toàn nhé!', fe: 'Cars have 4 wheels. Always wear your seat belt!', s: '🚗 🚙 🛞 ⛽' },
  { c: 'car', e: '🚌', vi: 'Xe buýt', en: 'Bus', k: 'xe buyt bus', fv: 'Xe buýt chở được rất nhiều người cùng một lúc.', fe: 'A bus can carry lots of people at once.', s: '🚌 🚏 👫 🏫' },
  { c: 'car', e: '🚒', vi: 'Xe cứu hoả', en: 'Fire truck', k: 'xe cuu hoa fire truck', fv: 'Xe cứu hoả màu đỏ, có thang dài và vòi phun nước để dập lửa. Số gọi cứu hoả là 114.', fe: 'Fire trucks are red with long ladders and hoses.', s: '🚒 🧑‍🚒 🔥 💦' },
  { c: 'car', e: '🚑', vi: 'Xe cứu thương', en: 'Ambulance', k: 'xe cuu thuong cap cuu ambulance', fv: 'Xe cứu thương đưa người bị ốm tới bệnh viện. Số gọi cấp cứu là 115.', fe: 'Ambulances take sick people to the hospital.', s: '🚑 🏥 🧑‍⚕️ 🚨' },
  { c: 'car', e: '🚓', vi: 'Xe cảnh sát', en: 'Police car', k: 'xe canh sat cong an police', fv: 'Xe cảnh sát có đèn xanh đỏ. Số gọi công an là 113.', fe: 'Police cars have flashing lights.', s: '🚓 👮 🚨 🛡️' },
  { c: 'car', e: '✈️', vi: 'Máy bay', en: 'Airplane', k: 'may bay airplane plane', fv: 'Máy bay bay trên bầu trời, đưa người đi rất xa.', fe: 'Airplanes fly in the sky and take people far away.', s: '✈️ 🛫 ☁️ 🧳' },
  { c: 'car', e: '🚂', vi: 'Tàu hoả', en: 'Train', k: 'tau hoa xe lua train', fv: 'Tàu hoả chạy trên đường ray, kêu xình xịch tu tu.', fe: 'Trains run on tracks and go choo choo.', s: '🚂 🚃 🛤️ 🚉' },
  { c: 'car', e: '🚀', vi: 'Tên lửa', en: 'Rocket', k: 'ten lua rocket', fv: 'Tên lửa bay lên vũ trụ, đưa nhà du hành lên mặt trăng.', fe: 'Rockets fly to space and take astronauts to the moon.', s: '🚀 🌕 👩‍🚀 ⭐' },
  { c: 'car', e: '🚲', vi: 'Xe đạp', en: 'Bicycle', k: 'xe dap bicycle bike', fv: 'Xe đạp có 2 bánh, đạp bằng chân. Nhớ đội mũ bảo hiểm nhé!', fe: 'Bikes have 2 wheels. Always wear a helmet!', s: '🚲 ⛑️ 🌳 🛣️' },
  { c: 'car', e: '🚢', vi: 'Tàu thuỷ', en: 'Ship', k: 'tau thuy thuyen ship boat', fv: 'Tàu thuỷ đi trên biển, chở người và hàng hoá.', fe: 'Ships sail on the sea carrying people and goods.', s: '🚢 ⛵ 🌊 ⚓' },
  { c: 'car', e: '🏍️', vi: 'Xe máy', en: 'Motorbike', k: 'xe may motorbike', fv: 'Xe máy có 2 bánh và động cơ. Ngồi xe máy phải đội mũ bảo hiểm.', fe: 'Motorbikes have 2 wheels and an engine. Wear a helmet!', s: '🏍️ ⛑️ 🛵 🛣️' },
  // thiên nhiên
  { c: 'nature', e: '☀️', vi: 'Mặt trời', en: 'Sun', k: 'mat troi sun', fv: 'Mặt trời là một ngôi sao rất lớn, cho chúng ta ánh sáng và hơi ấm.', fe: 'The sun is a big star that gives us light and warmth.', s: '☀️ 🌅 🌻 😎' },
  { c: 'nature', e: '🌙', vi: 'Mặt trăng', en: 'Moon', k: 'mat trang moon', fv: 'Mặt trăng sáng vào ban đêm. Rằm Trung thu trăng tròn nhất.', fe: 'The moon shines at night.', s: '🌙 🌕 ⭐ 🏮' },
  { c: 'nature', e: '⭐', vi: 'Ngôi sao', en: 'Star', k: 'ngoi sao star', fv: 'Các ngôi sao lấp lánh trên bầu trời đêm.', fe: 'Stars twinkle in the night sky.', s: '⭐ 🌟 ✨ 🌌' },
  { c: 'nature', e: '🌈', vi: 'Cầu vồng', en: 'Rainbow', k: 'cau vong rainbow', fv: 'Cầu vồng có 7 màu: đỏ, cam, vàng, lục, lam, chàm, tím.', fe: 'A rainbow has 7 colors: red, orange, yellow, green, blue, indigo, violet.', s: '🌈 🌦️ ☀️ 💧' },
  { c: 'nature', e: '🌧️', vi: 'Mưa', en: 'Rain', k: 'mua rain', fv: 'Mưa rơi từ những đám mây. Đi mưa nhớ mặc áo mưa nhé!', fe: 'Rain falls from clouds. Wear your raincoat!', s: '🌧️ ☔ 💧 🌱' },
  { c: 'nature', e: '❄️', vi: 'Tuyết', en: 'Snow', k: 'tuyet snow', fv: 'Tuyết là nước bị đông lạnh, trắng xoá. Có thể nặn người tuyết.', fe: 'Snow is frozen water. You can build a snowman!', s: '❄️ ⛄ 🧤 🏔️' },
  { c: 'nature', e: '🌋', vi: 'Núi lửa', en: 'Volcano', k: 'nui lua volcano', fv: 'Núi lửa phun ra dung nham rất nóng.', fe: 'Volcanoes erupt hot lava.', s: '🌋 🔥 ⛰️ 💨' },
  { c: 'nature', e: '🌊', vi: 'Biển', en: 'Sea', k: 'bien sea ocean', fv: 'Nước biển mặn. Ở biển có rất nhiều cá và san hô.', fe: 'Sea water is salty. Lots of fish live there.', s: '🌊 🏖️ 🐚 🦀' },
  { c: 'nature', e: '🌻', vi: 'Hoa hướng dương', en: 'Sunflower', k: 'hoa huong duong sunflower hoa flower', fv: 'Hoa hướng dương luôn quay về phía mặt trời.', fe: 'Sunflowers turn to face the sun.', s: '🌻 🌸 🌷 🌹' },
  { c: 'nature', e: '🌳', vi: 'Cái cây', en: 'Tree', k: 'cay tree', fv: 'Cây xanh cho chúng ta không khí trong lành và bóng mát.', fe: 'Trees give us fresh air and shade.', s: '🌳 🌲 🍃 🐿️' },
  { c: 'nature', e: '🌍', vi: 'Trái Đất', en: 'Earth', k: 'trai dat earth world', fv: 'Trái Đất là hành tinh chúng ta đang sống. Hãy bảo vệ Trái Đất nhé!', fe: 'Earth is the planet we live on. Let\'s protect it!', s: '🌍 🌎 🌏 💚' },
  // màu sắc
  { c: 'color', e: '🔴', vi: 'Màu đỏ', en: 'Red', k: 'mau do red', fv: 'Màu đỏ giống quả dâu tây, quả táo và xe cứu hoả.', fe: 'Red like strawberries, apples and fire trucks.', s: '🍓 🍎 🚒 ❤️' },
  { c: 'color', e: '🟡', vi: 'Màu vàng', en: 'Yellow', k: 'mau vang yellow', fv: 'Màu vàng giống quả chuối và mặt trời.', fe: 'Yellow like bananas and the sun.', s: '🍌 ☀️ 🌻 🐥' },
  { c: 'color', e: '🔵', vi: 'Màu xanh dương', en: 'Blue', k: 'mau xanh duong blue', fv: 'Màu xanh dương giống bầu trời và biển cả.', fe: 'Blue like the sky and the sea.', s: '🌊 🐳 💙 🫐' },
  { c: 'color', e: '🟢', vi: 'Màu xanh lá', en: 'Green', k: 'mau xanh la green', fv: 'Màu xanh lá giống lá cây và con ếch.', fe: 'Green like leaves and frogs.', s: '🍃 🐸 🥦 💚' },
  { c: 'color', e: '🟣', vi: 'Màu tím', en: 'Purple', k: 'mau tim purple', fv: 'Màu tím giống quả nho và quả cà tím.', fe: 'Purple like grapes and eggplants.', s: '🍇 🍆 💜 🔮' },
  { c: 'color', e: '🟠', vi: 'Màu cam', en: 'Orange color', k: 'mau cam orange color', fv: 'Màu cam giống quả cam và cà rốt.', fe: 'Orange like oranges and carrots.', s: '🍊 🥕 🧡 🦊' },
  // con người, nơi chốn
  { c: 'life', e: '🏫', vi: 'Trường học', en: 'School', k: 'truong hoc school', fv: 'Ở trường học, các bạn nhỏ được học chữ, học số và chơi cùng nhau.', fe: 'At school children learn letters, numbers and play together.', s: '🏫 📚 ✏️ 🎒' },
  { c: 'life', e: '🏥', vi: 'Bệnh viện', en: 'Hospital', k: 'benh vien hospital', fv: 'Bệnh viện là nơi các bác sĩ chữa bệnh cho mọi người.', fe: 'Doctors help sick people at the hospital.', s: '🏥 🧑‍⚕️ 💊 🩺' },
  { c: 'life', e: '🪥', vi: 'Đánh răng', en: 'Brush teeth', k: 'danh rang brush teeth', fv: 'Hãy đánh răng 2 lần mỗi ngày, sáng và tối, để răng trắng khoẻ.', fe: 'Brush your teeth twice a day, morning and night.', s: '🪥 🦷 😁 💧' },
  { c: 'life', e: '🧼', vi: 'Rửa tay', en: 'Wash hands', k: 'rua tay wash hands', fv: 'Rửa tay bằng xà phòng trước khi ăn và sau khi đi vệ sinh.', fe: 'Wash your hands with soap before eating.', s: '🧼 🙌 💦 🫧' },
  { c: 'life', e: '🎂', vi: 'Sinh nhật', en: 'Birthday', k: 'sinh nhat birthday', fv: 'Sinh nhật có bánh kem, nến và quà. Chúc mừng sinh nhật!', fe: 'Birthdays have cake, candles and presents!', s: '🎂 🎁 🎈 🎉' },
  { c: 'life', e: '🇻🇳', vi: 'Việt Nam', en: 'Vietnam', k: 'viet nam vietnam', fv: 'Việt Nam có lá cờ đỏ sao vàng. Thủ đô là Hà Nội.', fe: 'Vietnam\'s flag is red with a yellow star. The capital is Hanoi.', s: '🇻🇳 🏯 🍜 🌾' },
];
const KNOW_CATS = [
  { c: 'animal', e: '🐾', vi: 'Động vật', en: 'Animals', bg: '#ffe2b8' },
  { c: 'fruit', e: '🍎', vi: 'Đồ ăn', en: 'Food', bg: '#ffd1d1' },
  { c: 'car', e: '🚗', vi: 'Xe cộ', en: 'Vehicles', bg: '#cfe6ff' },
  { c: 'nature', e: '🌈', vi: 'Thiên nhiên', en: 'Nature', bg: '#d4f7d4' },
  { c: 'color', e: '🎨', vi: 'Màu sắc', en: 'Colors', bg: '#ecdcff' },
  { c: 'life', e: '🏫', vi: 'Cuộc sống', en: 'Daily life', bg: '#fff3b0' },
];

// ── bài hát (giai điệu dân gian, không bản quyền) ──
// ký hiệu: C4 = Đô; "-" kéo dài gấp đôi, "_" nửa, "." gấp rưỡi, "R" nghỉ
const SONGS = [
  { vi: 'Ngôi Sao Lấp Lánh', en: 'Twinkle Twinkle', e: '⭐', bg: 'linear-gradient(135deg,#2b5876,#4e4376)',
    n: 'C4 C4 G4 G4 A4 A4 G4- F4 F4 E4 E4 D4 D4 C4- G4 G4 F4 F4 E4 E4 D4- G4 G4 F4 F4 E4 E4 D4- C4 C4 G4 G4 A4 A4 G4- F4 F4 E4 E4 D4 D4 C4-' },
  { vi: 'Kìa Con Bướm Vàng', en: 'Brother John', e: '🦋', bg: 'linear-gradient(135deg,#f7971e,#ffd200)',
    n: 'C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4- E4 F4 G4- G4_ A4_ G4_ F4_ E4 C4 G4_ A4_ G4_ F4_ E4 C4 C4 G3 C4- C4 G3 C4-' },
  { vi: 'Chúc Mừng Sinh Nhật', en: 'Happy Birthday', e: '🎂', bg: 'linear-gradient(135deg,#ff6a88,#ff99ac)',
    n: 'G3_ G3_ A3 G3 C4 B3- G3_ G3_ A3 G3 D4 C4- G3_ G3_ G4 E4 C4 B3 A3- F4_ F4_ E4 C4 D4 C4-' },
  { vi: 'Bài Ca Niềm Vui', en: 'Ode to Joy', e: '🎻', bg: 'linear-gradient(135deg,#11998e,#38ef7d)',
    n: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4. D4_ D4- E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4. C4_ C4-' },
  { vi: 'Leng Keng', en: 'Jingle Bells', e: '🔔', bg: 'linear-gradient(135deg,#c31432,#240b36)',
    n: 'E4 E4 E4- E4 E4 E4- E4 G4 C4. D4_ E4-- F4 F4 F4. F4_ F4 E4 E4 E4_ E4_ E4 D4 D4 E4 D4- G4- E4 E4 E4- E4 E4 E4- E4 G4 C4. D4_ E4-- F4 F4 F4. F4_ F4 E4 E4 E4_ E4_ G4 G4 F4 D4 C4--' },
  { vi: 'Chú Cừu Nhỏ', en: 'Mary Had a Little Lamb', e: '🐑', bg: 'linear-gradient(135deg,#a1c4fd,#c2e9fb)',
    n: 'E4 D4 C4 D4 E4 E4 E4- D4 D4 D4- E4 G4 G4- E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4--' },
  { vi: 'Nông Trại Vui Vẻ', en: 'Old MacDonald', e: '🚜', bg: 'linear-gradient(135deg,#56ab2f,#a8e063)',
    n: 'G4 G4 G4 D4 E4 E4 D4- B4 B4 A4 A4 G4-- R D4 G4 G4 G4 D4 E4 E4 D4- B4 B4 A4 A4 G4--' },
];
function parseSong(str) {
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  return str.split(/\s+/).map((tok) => {
    let beats = 1;
    const m = tok.match(/^([A-GR])(#?)(\d?)([-_.]*)$/);
    if (!m) return null;
    for (const c of m[4]) beats *= c === '-' ? 2 : c === '_' ? 0.5 : 1.5;
    if (m[1] === 'R') return { midi: -1, beats };
    return { midi: 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] ? 1 : 0), beats };
  }).filter(Boolean);
}

const CITIES = [
  { vi: 'Hà Nội', en: 'Hanoi', base: 24 },
  { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City', base: 31 },
  { vi: 'Đà Nẵng', en: 'Da Nang', base: 28 },
  { vi: 'Đà Lạt', en: 'Da Lat', base: 18 },
  { vi: 'Hạ Long', en: 'Ha Long', base: 25 },
];
const WEATHERS = [
  { e: '☀️', vi: 'Nắng', en: 'Sunny', bg: 'linear-gradient(180deg,#2f80ed,#56ccf2)' },
  { e: '⛅', vi: 'Có mây', en: 'Partly cloudy', bg: 'linear-gradient(180deg,#4b79a1,#89a7c4)' },
  { e: '☁️', vi: 'Nhiều mây', en: 'Cloudy', bg: 'linear-gradient(180deg,#606c88,#a3acbf)' },
  { e: '🌧️', vi: 'Mưa', en: 'Rain', bg: 'linear-gradient(180deg,#373b44,#4286f4)' },
  { e: '⛈️', vi: 'Giông', en: 'Thunderstorm', bg: 'linear-gradient(180deg,#232526,#414345)' },
];

const VN_HOLIDAYS = {
  '1-1': { vi: 'Tết Dương lịch 🎆', en: 'New Year\'s Day 🎆' },
  '14-2': { vi: 'Lễ Tình nhân 💝', en: 'Valentine\'s Day 💝' },
  '8-3': { vi: 'Quốc tế Phụ nữ 💐', en: 'Women\'s Day 💐' },
  '30-4': { vi: 'Giải phóng miền Nam 🇻🇳', en: 'Reunification Day 🇻🇳' },
  '1-5': { vi: 'Quốc tế Lao động 🛠️', en: 'Labor Day 🛠️' },
  '1-6': { vi: 'Quốc tế Thiếu nhi 🎈', en: 'Children\'s Day 🎈' },
  '2-9': { vi: 'Quốc khánh 🇻🇳', en: 'National Day 🇻🇳' },
  '20-10': { vi: 'Phụ nữ Việt Nam 🌷', en: 'Vietnamese Women\'s Day 🌷' },
  '20-11': { vi: 'Nhà giáo Việt Nam 👩‍🏫', en: 'Teachers\' Day 👩‍🏫' },
  '24-12': { vi: 'Đêm Giáng sinh 🎄', en: 'Christmas Eve 🎄' },
  '25-12': { vi: 'Giáng sinh 🎅', en: 'Christmas 🎅' },
};
