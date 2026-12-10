import { Exercise, Lesson } from '../types/curriculum';

/**
 * HSK 1 Lesson Drills: 15 listening comprehension drills + 15 grammar/usage drills
 * ensuring every one of the 15 HSK 1 lessons has interactive practice AND listening comprehension.
 */
export const HSK1_LESSON_DRILLS: Exercise[] = [
  // Lesson 1
  {
    id: 'ex-hsk1-g01',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-1',
    type: 'grammar_choice',
    promptVi: 'Chọn câu phủ định đúng cho "Anh ấy không phải là giáo viên":',
    hanziContext: '他不是老师。',
    pinyinContext: 'Tā bú shì lǎoshī.',
    options: ['他不是老师。', '他没有是老师。', '他是老师不。', '他不老师。'],
    acceptedAnswers: ['他不是老师。'],
    explanationVi: 'Phủ định động từ hệ từ 是 luôn dùng 不 đặt ngay trước 是: 不是 (biến điệu bú shì).',
  },
  // Lesson 2
  {
    id: 'ex-hsk1-l02',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    type: 'listening_meaning',
    promptVi: 'Nghe câu hỏi và chọn nghĩa tiếng Việt chính xác:',
    hanziContext: '请问，你叫什么名字？',
    pinyinContext: 'Qǐngwèn, nǐ jiào shénme míngzi?',
    audioText: '请问，你叫什么名字？',
    options: [
      'Xin hỏi, bạn tên là gì?',
      'Xin hỏi, bạn là người nước nào?',
      'Xin hỏi, người kia là ai?',
      'Xin hỏi, bạn sống ở Bắc Kinh phải không?',
    ],
    acceptedAnswers: ['Xin hỏi, bạn tên là gì?'],
    explanationVi: '叫 (gọi là/tên là) + 什么名字 (tên gì).',
  },
  {
    id: 'ex-hsk1-g02',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-2',
    type: 'grammar_choice',
    promptVi: 'Để hỏi "Bạn là người nước nào?", câu nào có trật tự từ đúng?',
    hanziContext: '你是哪国人？',
    pinyinContext: 'Nǐ shì nǎ guó rén?',
    options: ['你是哪国人？', '哪国人你是？', '你是人哪国？', '你是谁国人？'],
    acceptedAnswers: ['你是哪国人？'],
    explanationVi: 'Từ để hỏi 哪 (nào) giữ nguyên vị trí của thành phần cần hỏi: 你是 + 哪国人？',
  },
  // Lesson 3
  {
    id: 'ex-hsk1-l03',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-3',
    type: 'listening_meaning',
    promptVi: 'Nghe câu tiếng Trung và chọn nghĩa chính xác:',
    hanziContext: '爸爸和妈妈都是老师。',
    pinyinContext: 'Bàba hé māma dōu shì lǎoshī.',
    audioText: '爸爸和妈妈都是老师。',
    options: [
      'Bố và mẹ đều là giáo viên.',
      'Bố là bác sĩ, mẹ là giáo viên.',
      'Con trai và con gái đều là học sinh.',
      'Bố và mẹ tôi không có ở nhà.',
    ],
    acceptedAnswers: ['Bố và mẹ đều là giáo viên.'],
    explanationVi: '爸爸和妈妈 (bố và mẹ) + 都 (đều) + 是老师 (là giáo viên).',
  },
  {
    id: 'ex-hsk1-g03',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-3',
    type: 'grammar_choice',
    promptVi: 'Chọn câu phủ định đúng cho động từ 有 ("Tôi không có con trai"):',
    hanziContext: '我没有儿子。',
    pinyinContext: 'Wǒ méiyǒu érzi.',
    options: ['我没有儿子。', '我不有儿子。', '我没是儿子。', '我有不儿子。'],
    acceptedAnswers: ['我没有儿子。'],
    explanationVi: 'Phủ định của 有 (có) BẮT BUỘC dùng 没 → 没有. Tuyệt đối không nói 不有.',
  },
  // Lesson 4
  {
    id: 'ex-hsk1-l04',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-4',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn thông tin chính xác:',
    hanziContext: '我有三本汉语书。',
    pinyinContext: 'Wǒ yǒu sān běn Hànyǔ shū.',
    audioText: '我有三本汉语书。',
    options: [
      'Tôi có ba quyển sách tiếng Trung.',
      'Tôi có bốn người bạn Trung Quốc.',
      'Con gái tôi năm tuổi rồi.',
      'Tôi mua một ít hoa quả.',
    ],
    acceptedAnswers: ['Tôi có ba quyển sách tiếng Trung.'],
    explanationVi: '三本 (ba quyển) + 汉语书 (sách tiếng Trung).',
  },
  {
    id: 'ex-hsk1-g04',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-4',
    type: 'grammar_choice',
    promptVi: 'Điền lượng từ thích hợp: "五 ___ 汉语书" (5 quyển sách tiếng Trung):',
    hanziContext: '五本汉语书',
    pinyinContext: 'wǔ běn Hànyǔ shū',
    options: ['本 (běn)', '岁 (suì)', '块 (kuài)', '点 (diǎn)'],
    acceptedAnswers: ['本 (běn)'],
    explanationVi: '本 (běn) là lượng từ chuyên dùng cho sách vở, tài liệu đóng tập.',
  },
  // Lesson 5
  {
    id: 'ex-hsk1-l05',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-5',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn nghĩa tiếng Việt chính xác:',
    hanziContext: '今天九月十号，星期三。',
    pinyinContext: 'Jīntiān jiǔ yuè shí hào, xīngqīsān.',
    audioText: '今天九月十号，星期三。',
    options: [
      'Hôm nay là thứ Tư, ngày 10 tháng 9.',
      'Hôm nay là thứ Ba, ngày 9 tháng 10.',
      'Ngày mai là thứ Tư, ngày 10 tháng 9.',
      'Hôm qua là thứ Năm, ngày 9 tháng 8.',
    ],
    acceptedAnswers: ['Hôm nay là thứ Tư, ngày 10 tháng 9.'],
    explanationVi: '九月 (tháng 9) + 十号 (ngày 10) + 星期三 (thứ Tư). Lưu ý tiếng Trung đặt tháng trước ngày.',
  },
  {
    id: 'ex-hsk1-g05',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-5',
    type: 'grammar_choice',
    promptVi: 'Cách nói "8 giờ sáng hôm nay" theo đúng quy tắc Lớn → Nhỏ là:',
    hanziContext: '今天上午八点',
    pinyinContext: 'jīntiān shàngwǔ bā diǎn',
    options: ['今天上午八点', '八点上午今天', '上午今天八点', '今天八点上午'],
    acceptedAnswers: ['今天上午八点'],
    explanationVi: 'Trật tự thời gian tiếng Trung luôn đi từ lớn đến nhỏ: Ngày (今天) → Buổi (上午) → Giờ (八点).',
  },
  // Lesson 6
  {
    id: 'ex-hsk1-l06',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn nghĩa chính xác:',
    hanziContext: '我在学校学习写汉字。',
    pinyinContext: 'Wǒ zài xuéxiào xuéxí xiě Hànzì.',
    audioText: '我在学校学习写汉字。',
    options: [
      'Tôi học viết chữ Hán ở trường.',
      'Tôi đọc sách tiếng Trung ở nhà.',
      'Cô giáo nghe học sinh nói tiếng Trung.',
      'Tôi không thích viết chữ Hán.',
    ],
    acceptedAnswers: ['Tôi học viết chữ Hán ở trường.'],
    explanationVi: '在学校 (ở trường) + 学习 (học) + 写汉字 (viết chữ Hán).',
  },
  {
    id: 'ex-hsk1-g06',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-6',
    type: 'grammar_choice',
    promptVi: 'Động từ nào mang nghĩa "đọc thành tiếng" (khác với 看书 đọc thầm)?',
    hanziContext: '读',
    pinyinContext: 'dú',
    options: ['读 (dú)', '写 (xiě)', '听 (tīng)', '看 (kàn)'],
    acceptedAnswers: ['读 (dú)'],
    explanationVi: '读 (dú) nhấn mạnh đọc phát ra tiếng (读课文, 读这个字); 看书 thường chỉ đọc sách bằng mắt.',
  },
  // Lesson 7
  {
    id: 'ex-hsk1-l07',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-7',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn nghĩa chính xác:',
    hanziContext: '王先生在医院工作，他是医生。',
    pinyinContext: 'Wáng xiānsheng zài yīyuàn gōngzuò, tā shì yīshēng.',
    audioText: '王先生在医院工作，他是医生。',
    options: [
      'Ông Vương làm việc ở bệnh viện, ông ấy là bác sĩ.',
      'Cô Vương học ở trường, cô ấy là sinh viên.',
      'Ông Vương mua một chiếc máy tính ở cửa hàng.',
      'Bố tôi đến bệnh viện gặp bác sĩ Vương.',
    ],
    acceptedAnswers: ['Ông Vương làm việc ở bệnh viện, ông ấy là bác sĩ.'],
    explanationVi: '王先生 (Ông Vương) + 在医院工作 (làm việc ở bệnh viện) + 他是医生 (ông ấy là bác sĩ).',
  },
  {
    id: 'ex-hsk1-g07',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-7',
    type: 'grammar_choice',
    promptVi: 'Cách xưng hô "Cô Lý" nào đúng trật tự tiếng Trung?',
    hanziContext: '李小姐',
    pinyinContext: 'Lǐ xiǎojiě',
    options: ['李小姐', '小姐李', '李的小姐', '很李小姐'],
    acceptedAnswers: ['李小姐'],
    explanationVi: 'Trong tiếng Trung, họ luôn đặt TRƯỚC danh xưng 先生 / 小姐 / 老师 (李小姐, 王先生, 张老师).',
  },
  // Lesson 8
  {
    id: 'ex-hsk1-l08',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-8',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn nghĩa tiếng Việt đúng:',
    hanziContext: '今天中午我想去饭店吃中国菜。',
    pinyinContext: 'Jīntiān zhōngwǔ wǒ xiǎng qù fàndiàn chī Zhōngguó cài.',
    audioText: '今天中午我想去饭店吃中国菜。',
    options: [
      'Trưa hôm nay tôi muốn đến nhà hàng ăn món ăn Trung Quốc.',
      'Tối hôm nay tôi ở nhà nấu cơm và uống trà.',
      'Hôm qua tôi đã mua một ít táo ở nhà hàng.',
      'Bạn tôi không thích ăn cơm ở nhà hàng.',
    ],
    acceptedAnswers: ['Trưa hôm nay tôi muốn đến nhà hàng ăn món ăn Trung Quốc.'],
    explanationVi: '今天中午 (trưa hôm nay) + 我想去饭店 (tôi muốn đến nhà hàng) + 吃中国菜 (ăn món Trung Quốc).',
  },
  {
    id: 'ex-hsk1-g08',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-8',
    type: 'grammar_choice',
    promptVi: 'Cụm từ nào diễn đạt "uống một chút nước" chính xác nhất?',
    hanziContext: '喝一点儿水',
    pinyinContext: 'hē yìdiǎnr shuǐ',
    options: ['喝一点儿水', '喝水一点儿', '一点儿喝水', '喝几个水'],
    acceptedAnswers: ['喝一点儿水'],
    explanationVi: '一点儿 (một chút) đặt ngay trước danh từ không đếm được: 喝一点儿水, 吃一点儿米饭.',
  },
  // Lesson 9
  {
    id: 'ex-hsk1-l09',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-9',
    type: 'listening_meaning',
    promptVi: 'Nghe câu hỏi mua sắm và chọn nghĩa chính xác:',
    hanziContext: '这件衣服很漂亮，多少钱？',
    pinyinContext: 'Zhè jiàn yīfu hěn piàoliang, duōshao qián?',
    audioText: '这件衣服很漂亮，多少钱？',
    options: [
      'Bộ quần áo này rất đẹp, bao nhiêu tiền vậy?',
      'Cái cốc này quá lớn, tôi không mua đâu.',
      'Cửa hàng kia có rất nhiều quần áo đẹp.',
      'Hôm qua tôi đã mua hai mươi tệ hoa quả.',
    ],
    acceptedAnswers: ['Bộ quần áo này rất đẹp, bao nhiêu tiền vậy?'],
    explanationVi: '衣服 (quần áo) + 很漂亮 (rất đẹp) + 多少钱 (bao nhiêu tiền).',
  },
  {
    id: 'ex-hsk1-g09',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-9',
    type: 'grammar_choice',
    promptVi: 'Câu nào mô tả "Cái cốc này rất lớn" đúng ngữ pháp tiếng Trung?',
    hanziContext: '这个杯子很大。',
    pinyinContext: 'Zhège bēizi hěn dà.',
    options: ['这个杯子很大。', '这个杯子是大。', '这个大杯子是。', '杯子这个很大。'],
    acceptedAnswers: ['这个杯子很大。'],
    explanationVi: 'Tuyệt đối không dịch "là lớn" thành 是大; câu vị ngữ tính từ dùng 很 + Tính từ.',
  },
  // Lesson 10
  {
    id: 'ex-hsk1-l10',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-10',
    type: 'listening_meaning',
    promptVi: 'Nghe câu mô tả vị trí và chọn đáp án đúng:',
    hanziContext: '我的电脑在桌子上，书在椅子下面。',
    pinyinContext: 'Wǒ de diànnǎo zài zhuōzi shàng, shū zài yǐzi xiàmian.',
    audioText: '我的电脑在桌子上，书在椅子下面。',
    options: [
      'Máy tính của tôi ở trên bàn, còn sách ở dưới ghế.',
      'Sách của tôi ở trên bàn, máy tính ở trong nhà.',
      'Phía trước bàn là ghế, phía sau là cửa hàng.',
      'Tôi sống gần trường học và bệnh viện.',
    ],
    acceptedAnswers: ['Máy tính của tôi ở trên bàn, còn sách ở dưới ghế.'],
    explanationVi: '桌子上 (trên bàn) và 椅子下面 (dưới ghế) đều đặt danh từ trước phương vị từ.',
  },
  {
    id: 'ex-hsk1-g10',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-10',
    type: 'grammar_choice',
    promptVi: 'Dịch đúng câu "Tôi sống ở Bắc Kinh":',
    hanziContext: '我住在北京。',
    pinyinContext: 'Wǒ zhù zài Běijīng.',
    options: ['我住在北京。', '我在北京住。', '我是住北京。', '北京住在我。'],
    acceptedAnswers: ['我住在北京。'],
    explanationVi: 'Với động từ 住 (cư trú), giới từ 在 đứng ngay sau động từ tạo cụm cố định 住在 + Địa điểm.',
  },
  // Lesson 11
  {
    id: 'ex-hsk1-l11',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-11',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn nghĩa chính xác:',
    hanziContext: '明天上午我坐飞机去北京。',
    pinyinContext: 'Míngtiān shàngwǔ wǒ zuò fēijī qù Běijīng.',
    audioText: '明天上午我坐飞机去北京。',
    options: [
      'Sáng mai tôi đi máy bay đến Bắc Kinh.',
      'Chiều mai tôi đi taxi về nhà.',
      'Hôm qua bạn tôi lái xe đến trường.',
      'Tôi không biết đi Bắc Kinh bằng cách nào.',
    ],
    acceptedAnswers: ['Sáng mai tôi đi máy bay đến Bắc Kinh.'],
    explanationVi: '坐飞机 (đi máy bay) đặt trước 去北京 (đi Bắc Kinh).',
  },
  {
    id: 'ex-hsk1-g11',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-11',
    type: 'grammar_choice',
    promptVi: 'Chọn câu diễn đạt đúng "Tôi đi taxi về nhà":',
    hanziContext: '我坐出租车回家。',
    pinyinContext: 'Wǒ zuò chūzūchē huí jiā.',
    options: ['我坐出租车回家。', '我回家坐出租车。', '我开家出租车。', '我坐家回出租车。'],
    acceptedAnswers: ['我坐出租车回家。'],
    explanationVi: 'Phương tiện di chuyển (坐出租车) luôn đứng TRƯỚC động từ mục đích (回家).',
  },
  // Lesson 12
  {
    id: 'ex-hsk1-l12',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-12',
    type: 'listening_meaning',
    promptVi: 'Nghe dự báo thời tiết ngắn và chọn nghĩa đúng:',
    hanziContext: '今天天气太热了，明天会下雨。',
    pinyinContext: 'Jīntiān tiānqì tài rè le, míngtiān huì xià yǔ.',
    audioText: '今天天气太热了，明天会下雨。',
    options: [
      'Thời tiết hôm nay nóng quá, ngày mai sẽ mưa.',
      'Thời tiết hôm nay rất lạnh, đang có mưa.',
      'Thời tiết hôm nay không nóng lắm, ngày mai rất đẹp.',
      'Hôm qua trời mưa cả ngày nên rất lạnh.',
    ],
    acceptedAnswers: ['Thời tiết hôm nay nóng quá, ngày mai sẽ mưa.'],
    explanationVi: '太热了 (nóng quá) + 明天会下雨 (ngày mai sẽ mưa).',
  },
  {
    id: 'ex-hsk1-g12',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-12',
    type: 'grammar_choice',
    promptVi: 'Để hỏi "Thời tiết hôm nay thế nào?", nên dùng từ để hỏi nào?',
    hanziContext: '今天天气怎么样？',
    pinyinContext: 'Jīntiān tiānqì zěnmeyàng?',
    options: ['怎么样 (zěnmeyàng)', '怎么 (zěnme)', '多少 (duōshao)', '谁 (shéi)'],
    acceptedAnswers: ['怎么样 (zěnmeyàng)'],
    explanationVi: '怎么样 đứng cuối câu để hỏi tình trạng/đánh giá ("thế nào?"), còn 怎么 đứng trước động từ hỏi cách thức.',
  },
  // Lesson 13
  {
    id: 'ex-hsk1-l13',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-13',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn nghĩa chính xác:',
    hanziContext: '我会说一点儿汉语，也很喜欢听汉语歌。',
    pinyinContext: 'Wǒ huì shuō yìdiǎnr Hànyǔ, yě hěn xǐhuan tīng Hànyǔ gē.',
    audioText: '我会说一点儿汉语，也很喜欢听汉语歌。',
    options: [
      'Tôi biết nói một chút tiếng Trung và cũng rất thích nghe nhạc Hoa.',
      'Tôi không thể đi trường học hôm nay vì trời mưa.',
      'Tôi rất nhớ bố mẹ ở nhà.',
      'Quen biết bạn tôi rất vui.',
    ],
    acceptedAnswers: ['Tôi biết nói một chút tiếng Trung và cũng rất thích nghe nhạc Hoa.'],
    explanationVi: '会说一点儿汉语 (biết nói một chút tiếng Trung) + 很喜欢 (rất thích).',
  },
  {
    id: 'ex-hsk1-g13',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-13',
    type: 'grammar_choice',
    promptVi: 'Phân biệt 会 và 能: Câu "Tôi biết nấu món ăn Trung Quốc" (kỹ năng học được) dùng từ nào?',
    hanziContext: '我会做中国菜。',
    pinyinContext: 'Wǒ huì zuò Zhōngguó cài.',
    options: ['我会做中国菜。', '我认识做中国菜。', '我是做中国菜。', '我有做中国菜。'],
    acceptedAnswers: ['我会做中国菜。'],
    explanationVi: '会 biểu thị kỹ năng thông qua học tập mới có được (会说汉语, 会做菜, 会开车).',
  },
  // Lesson 14
  {
    id: 'ex-hsk1-l14',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-14',
    type: 'listening_meaning',
    promptVi: 'Nghe câu và chọn nghĩa tiếng Việt đúng:',
    hanziContext: '喂，你在家看电视呢吗？我没看见小猫。',
    pinyinContext: 'Wèi, nǐ zài jiā kàn diànshì ne ma? Wǒ méi kànjiàn xiǎo māo.',
    audioText: '喂，你在家看电视呢吗？我没看见小猫。',
    options: [
      'Alo, bạn đang xem tivi ở nhà à? Tôi không nhìn thấy con mèo nhỏ đâu.',
      'Alo, tối nay bạn đi xem phim với tôi nhé?',
      'Con chó nhỏ đang ngủ ở dưới bàn.',
      'Bố đang gọi điện thoại cho bác sĩ.',
    ],
    acceptedAnswers: ['Alo, bạn đang xem tivi ở nhà à? Tôi không nhìn thấy con mèo nhỏ đâu.'],
    explanationVi: '在家看电视呢 (đang xem tivi ở nhà) + 没看见小猫 (không nhìn thấy mèo nhỏ).',
  },
  {
    id: 'ex-hsk1-g14',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-14',
    type: 'grammar_choice',
    promptVi: 'Phủ định của "看见" (nhìn thấy) dùng phó từ nào?',
    hanziContext: '我没看见他。',
    pinyinContext: 'Wǒ méi kànjiàn tā.',
    options: ['没看见 (méi kànjiàn)', '不看见 (bú kànjiàn)', '没有是看见', '太看见了'],
    acceptedAnswers: ['没看见 (méi kànjiàn)'],
    explanationVi: '看见 là động từ có bổ ngữ kết quả, nên khi phủ định sự việc đã xảy ra phải dùng 没 (没看见).',
  },
  // Lesson 15
  {
    id: 'ex-hsk1-l15',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-15',
    type: 'listening_meaning',
    promptVi: 'Nghe đoạn tổng hợp HSK 1 và chọn nội dung chính xác:',
    hanziContext: '昨天天气很冷，我和同学没去商店，在家看电影喝茶。',
    pinyinContext: 'Zuótiān tiānqì hěn lěng, wǒ hé tóngxué méi qù shāngdiàn, zài jiā kàn diànyǐng hē chá.',
    audioText: '昨天天气很冷，我和同学没去商店，在家看电影喝茶。',
    options: [
      'Hôm qua trời rất lạnh, tôi và bạn học không đi cửa hàng mà ở nhà xem phim uống trà.',
      'Ngày mai trời rất nóng, tôi và bạn học đi taxi ra sân bay.',
      'Hôm qua tôi đi nhà hàng ăn cơm với gia đình.',
      'Hôm nay tôi đến trường học viết chữ Hán.',
    ],
    acceptedAnswers: ['Hôm qua trời rất lạnh, tôi và bạn học không đi cửa hàng mà ở nhà xem phim uống trà.'],
    explanationVi: 'Câu tổng hợp sử dụng thời gian quá khứ (昨天), phủ định 没去, trạng ngữ nơi chốn (在家) và chuỗi hành động (看电影喝茶).',
  },
  {
    id: 'ex-hsk1-g15',
    level: 'hsk-1',
    lessonId: 'lesson-hsk1-15',
    type: 'grammar_choice',
    promptVi: 'Câu nào sau đây tuân thủ ĐẦY ĐỦ trật tự câu chuẩn HSK 1 (Chủ ngữ + Thời gian + Nơi chốn + Hành động)?',
    hanziContext: '我明天上午在学校学习汉语。',
    pinyinContext: 'Wǒ míngtiān shàngwǔ zài xuéxiào xuéxí Hànyǔ.',
    options: [
      '我明天上午在学校学习汉语。',
      '我学习汉语在学校明天上午。',
      '我在学校学习汉语明天上午。',
      '明天上午我在学习汉语学校。',
    ],
    acceptedAnswers: ['我明天上午在学校学习汉语。'],
    explanationVi: 'Công thức vàng HSK 1: [Thời gian] + Chủ ngữ + [Thời gian] + 在 + Địa điểm + Động từ + Tân ngữ.',
  },
];

/**
 * 15 Progressive HSK 1 Lessons (HSK 2.0 Standard — 150 Official Words + 3 Preserved Supplementary Words).
 * Preserves legacy IDs lesson-hsk1-1 and lesson-hsk1-2 for 100% progress compatibility.
 */
export const HSK1_COMPLETE_LESSONS: Lesson[] = [
  {
    id: 'lesson-hsk1-1',
    levelId: 'hsk-1',
    order: 11,
    titleVi: 'Bài HSK 1.1: Chào hỏi, Lịch sự & Câu chữ 是 (shì)',
    subtitleVi: 'Chào hỏi cơ bản, cảm ơn, xin lỗi, khẳng định với 是, phủ định 不是 và câu hỏi 吗',
    status: 'available',
    objectivesVi: [
      'Sử dụng thành thạo 12 từ giao tiếp nhập môn (你好, 谢谢, 不客气, 对不起, 没关系, 再见, 请, 喂, 好).',
      'Nắm vững cấu trúc SVO cơ bản, câu chữ 是 (shì), phủ định 不是 (bú shì) và câu hỏi Có/Không với 吗 (ma).',
      'Nhận diện biến điệu thực tế trong 你好 (ní hǎo), 不是 (bú shì), 不客气 (bú kèqi).',
    ],
    sections: [
      {
        headingVi: '1. Giao tiếp lịch sự & Biến điệu quan trọng',
        bodyVi:
          'Ngay từ bài đầu tiên, hãy để ý 2 quy tắc biến điệu khi nói: (1) Hai thanh 3 đi liền nhau đổi âm đầu sang thanh 2: 你好 (nǐ hǎo → ní hǎo). (2) Chữ 不 (bù - thanh 4) đứng trước thanh 4 đổi thành thanh 2: 不是 (bú shì), 不客气 (bú kèqi). Lưu ý: 你好 được giữ làm mục từ bổ trợ bên cạnh mục từ chính thức 好 trong danh mục HSK 1 (2.0).',
        examples: [
          { hanzi: '你好！请喝茶。', pinyin: 'Ní hǎo! Qǐng hē chá.', meaningVi: 'Xin chào! Xin mời uống trà.' },
          { hanzi: '对不起！— 没关系！', pinyin: 'Duìbuqǐ! — Méi guānxi!', meaningVi: 'Xin lỗi! — Không sao đâu!' },
        ],
      },
      {
        headingVi: '2. Câu chữ 是 (shì), phủ định 不是 và câu hỏi 吗 (ma)',
        bodyVi:
          'Cấu trúc khẳng định: Chủ ngữ + 是 + Danh từ. Phủ định: đặt 不 ngay trước 是. Để biến bất kỳ câu trần thuật nào thành câu hỏi Có/Không, chỉ cần thêm trợ từ 吗 (thanh nhẹ) ở cuối câu mà KHÔNG đảo ngữ.',
        examples: [
          { hanzi: '我是学生，他不是老师。', pinyin: 'Wǒ shì xuésheng, tā bú shì lǎoshī.', meaningVi: 'Tôi là học sinh, anh ấy không phải là giáo viên.' },
          { hanzi: '你好吗？/ 你是学生吗？', pinyin: 'Nǐ hǎo ma? / Nǐ shì xuésheng ma?', meaningVi: 'Bạn khỏe không? / Bạn là học sinh phải không?' },
        ],
      },
    ],
    commonMistakesVi: [
      'Đặt 吗 ở đầu câu hoặc dùng cả 吗 lẫn từ để hỏi (như 什么) trong cùng một câu — sai ngữ pháp.',
      'Quên biến điệu đọc cứng "bù shì" thay vì "bú shì" hay "nǐ hǎo" nặng cả hai thanh 3.',
      'Dùng 是 trước tính từ (ví dụ nói sai "我是好" thay vì "我很好").',
    ],
    summaryVi: 'Bạn đã làm chủ bộ câu xã giao tối thiểu, câu chữ 是/不是 và cách đặt câu hỏi Có/Không với 吗.',
    completionCriteriaVi: 'Hoàn thành ít nhất 3 bài tập bên dưới và nghe lặp lại toàn bộ 12 từ vựng của Bài 1.',
    vocabIds: [
      'voc-hsk1-01', 'voc-hsk1-02', 'voc-hsk1-03', 'voc-hsk1-04', 'voc-hsk1-05', 'voc-hsk1-06',
      'voc-hsk1-31', 'voc-hsk1-32', 'voc-hsk1-35', 'voc-hsk1-36', 'voc-hsk1-37', 'voc-hsk1-38',
    ],
    exerciseIds: ['ex-sent-02', 'ex-sent-03', 'ex-sent-08', 'ex-sent-11', 'ex-drill-04', 'ex-hsk1-g01'],
  },
  {
    id: 'lesson-hsk1-2',
    levelId: 'hsk-1',
    order: 12,
    titleVi: 'Bài HSK 1.2: Tự giới thiệu, Đại từ & Từ để hỏi (什么, 谁, 哪, 呢)',
    subtitleVi: 'Đại từ nhân xưng, hỏi tên, quốc tịch, nhận diện người và hỏi ngược với 呢',
    status: 'available',
    objectivesVi: [
      'Phân biệt đại từ nhân xưng 我, 你, 他, 她, 我们 (lưu ý 他 và 她 đọc giống hệt nhau là tā).',
      'Đặt câu hỏi thông tin bằng 什么 (gì), 谁 (ai), 哪 (nào) và trợ từ hỏi ngược 呢 (còn... thì sao?).',
      'Giới thiệu tên (叫), quốc tịch (中国人) và nơi xuất thân (北京人).',
    ],
    sections: [
      {
        headingVi: '1. Nguyên tắc vàng của từ để hỏi (什么, 谁, 哪)',
        bodyVi:
          'Trong tiếng Trung, câu hỏi có từ để hỏi KHÔNG đảo trật tự từ như tiếng Anh và KHÔNG thêm 吗 ở cuối câu. Chỉ cần đặt 什么, 谁, 哪 vào đúng vị trí của thông tin bạn muốn hỏi.',
        examples: [
          { hanzi: '你叫什么名字？', pinyin: 'Nǐ jiào shénme míngzi?', meaningVi: 'Bạn tên là gì?' },
          { hanzi: '你是哪国人？— 我是中国人。', pinyin: 'Nǐ shì nǎ guó rén? — Wǒ shì Zhōngguó rén.', meaningVi: 'Bạn là người nước nào? — Tôi là người Trung Quốc.' },
          { hanzi: '那个人是谁？', pinyin: 'Nàge rén shì shéi?', meaningVi: 'Người kia là ai?' },
        ],
      },
      {
        headingVi: '2. Câu hỏi tỉnh lược với 呢 (ne)',
        bodyVi:
          'Sau khi giới thiệu về mình, chỉ cần nói "你呢？" (Còn bạn thì sao?) để hỏi lại cùng nội dung mà không phải lặp lại cả câu dài.',
        examples: [
          { hanzi: '我是北京人，你呢？', pinyin: 'Wǒ shì Běijīng rén, nǐ ne?', meaningVi: 'Tôi là người Bắc Kinh, còn bạn?' },
        ],
      },
    ],
    commonMistakesVi: [
      'Thêm 吗 vào cuối câu đã có 什么/谁/哪 (ví dụ sai: "你叫什么名字吗？").',
      'Nhầm lẫn giữa 哪 (nǎ - thanh 3, "nào") và 那 (nà - thanh 4, "kia/đó").',
    ],
    summaryVi: 'Bạn đã có thể tự giới thiệu tên, quốc tịch, hỏi thông tin về người khác bằng 什么/谁/哪 và hỏi lại tự nhiên bằng 呢.',
    completionCriteriaVi: 'Hoàn thành bài tập sắp xếp câu, bài nghe hiểu và đọc to được 15 từ vựng Bài 2.',
    vocabIds: [
      'voc-hsk1-07', 'voc-hsk1-08', 'voc-hsk1-09', 'voc-hsk1-10', 'voc-hsk1-11', 'voc-hsk1-16',
      'voc-hsk1-39', 'voc-hsk1-40', 'voc-hsk1-41', 'voc-hsk1-42', 'voc-hsk1-43', 'voc-hsk1-44',
      'voc-hsk1-46', 'voc-hsk1-47', 'voc-hsk1-48',
    ],
    exerciseIds: ['ex-sent-17', 'ex-sent-18', 'ex-sent-19', 'ex-sent-20', 'ex-hsk1-l02', 'ex-hsk1-g02'],
  },
  {
    id: 'lesson-hsk1-3',
    levelId: 'hsk-1',
    order: 13,
    titleVi: 'Bài HSK 1.3: Gia đình, Sở hữu 的, 有/没有, 和 & 都',
    subtitleVi: 'Giới thiệu người thân, quan hệ sở hữu với 的, nói có/không có và liên kết câu',
    status: 'available',
    objectivesVi: [
      'Gọi tên các thành viên gia đình và mối quan hệ (爸爸, 妈妈, 儿子, 女儿, 朋友, 同学, 家).',
      'Sử dụng trợ từ sở hữu 的 (ngược trật tự tiếng Việt) và phân biệt trường hợp được lược bỏ 的.',
      'Nắm chắc cặp 有 / 没有, liên từ 和 (chỉ nối danh từ) và phó từ 都 (đều).',
    ],
    sections: [
      {
        headingVi: '1. Trợ từ sở hữu 的 (de) & Động từ 有 / 没有',
        bodyVi:
          'Cụm sở hữu đặt Chủ sở hữu + 的 + Danh từ (我的书 = sách của tôi). Với người thân/bạn thân (我妈妈, 我朋友, 我家), có thể lược bỏ 的 cho tự nhiên. Khi phủ định 有 (có), BẮT BUỘC dùng 没有, tuyệt đối không nói 不有.',
        examples: [
          { hanzi: '这是我的朋友。', pinyin: 'Zhè shì wǒ de péngyou.', meaningVi: 'Đây là bạn của tôi.' },
          { hanzi: '我有女儿，没有儿子。', pinyin: 'Wǒ yǒu nǚ’ér, méiyǒu érzi.', meaningVi: 'Tôi có con gái, không có con trai.' },
        ],
      },
      {
        headingVi: '2. Liên từ 和 (hé), Phó từ 都 (dōu) & Lưu ý từ bổ trợ 也 (yě)',
        bodyVi:
          '和 chỉ dùng nối danh từ hoặc đại từ (爸爸和妈妈), KHÔNG dùng nối hai mệnh đề có động từ khác nhau. 都 (đều) đứng sau chủ ngữ số nhiều và trước động từ. Mẹo mở rộng: phó từ 也 (cũng — thuộc HSK 2, hay gặp trong hội thoại) cũng luôn đứng trước động từ, và nếu đi cùng 都 thì đặt 也 TRƯỚC 都 (也都).',
        examples: [
          { hanzi: '爸爸和妈妈都是老师。', pinyin: 'Bàba hé māma dōu shì lǎoshī.', meaningVi: 'Bố và mẹ đều là giáo viên.' },
          { hanzi: '我们都是同学。', pinyin: 'Wǒmen dōu shì tóngxué.', meaningVi: 'Chúng tôi đều là bạn học.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Dùng "不有" thay vì "没有" khi phủ định sở hữu.',
      'Đặt 都 trước chủ ngữ như tiếng Việt ("Đều chúng tôi là..." → sai; đúng phải là "我们都是...").',
      'Dùng 和 để nối hai câu hoàn chỉnh như chữ "và" trong tiếng Việt.',
    ],
    summaryVi: 'Bạn đã biết giới thiệu gia đình, biểu đạt sở hữu chuẩn trật tự tiếng Trung và dùng đúng 没有, 和, 都.',
    completionCriteriaVi: 'Hoàn thành toàn bộ 6 bài tập thực hành và bài nghe hiểu của Bài 3.',
    vocabIds: [
      'voc-hsk1-14', 'voc-hsk1-15', 'voc-hsk1-49', 'voc-hsk1-50', 'voc-hsk1-51', 'voc-hsk1-52',
      'voc-hsk1-53', 'voc-hsk1-56', 'voc-hsk1-57', 'voc-hsk1-58', 'voc-hsk1-59', 'voc-hsk1-60',
    ],
    exerciseIds: ['ex-sent-24', 'ex-sent-25', 'ex-sent-26', 'ex-sent-27', 'ex-hsk1-l03', 'ex-hsk1-g03'],
  },
  {
    id: 'lesson-hsk1-4',
    levelId: 'hsk-1',
    order: 14,
    titleVi: 'Bài HSK 1.4: Số đếm 1–99, Tuổi tác & Lượng từ (个, 本, 些)',
    subtitleVi: 'Đếm số, hỏi tuổi với 几岁, kết hợp Số từ + Lượng từ + Danh từ, và 多 / 少',
    status: 'available',
    objectivesVi: [
      'Đọc và ghép số từ 1 đến 99 từ 10 chữ số gốc 一 đến 十.',
      'Nắm vững công thức bắt buộc: Số từ + Lượng từ (个, 本) + Danh từ.',
      'Hỏi số lượng ít và tuổi trẻ nhỏ bằng 几 (jǐ) và phân biệt 多 / 少.',
    ],
    sections: [
      {
        headingVi: '1. Ghép số 11–99 & Biến điệu của 一 (yī)',
        bodyVi:
          'Từ 10 chữ số 一 (1) đến 十 (10), bạn ghép ngay được mọi số tới 99: 12 = 十二, 25 = 二十五, 99 = 九十九. Khi 一 đứng trước thanh 4 (như 一个, 一些) đọc biến điệu thành yí (yí gè); đứng trước thanh 1/2/3 đọc là yì (yì běn).',
        examples: [
          { hanzi: '我有一个中国朋友。', pinyin: 'Wǒ yǒu yí gè Zhōngguó péngyou.', meaningVi: 'Tôi có một người bạn Trung Quốc.' },
          { hanzi: '我有三本汉语书。', pinyin: 'Wǒ yǒu sān běn Hànyǔ shū.', meaningVi: 'Tôi có ba quyển sách tiếng Trung.' },
        ],
      },
      {
        headingVi: '2. Hỏi số lượng & tuổi với 几 (jǐ) + 岁 (suì)',
        bodyVi:
          'Sau 几 luôn cần lượng từ trước danh từ (几个朋友, 几本书). Khi nói tuổi, KHÔNG dùng động từ 是: chủ ngữ + số tuổi + 岁 (+ 了).',
        examples: [
          { hanzi: '你女儿几岁了？— 她五岁了。', pinyin: 'Nǐ nǚ’ér jǐ suì le? — Tā wǔ suì le.', meaningVi: 'Con gái bạn mấy tuổi rồi? — Bé năm tuổi rồi.' },
          { hanzi: '我们学校有很多学生。', pinyin: 'Wǒmen xuéxiào yǒu hěn duō xuésheng.', meaningVi: 'Trường chúng tôi có rất nhiều học sinh.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Quên lượng từ giữa số đếm và danh từ (nói sai "三书" thay vì "三本书").',
      'Thêm 是 khi nói tuổi ("我女儿是五岁" → không tự nhiên; đúng là "我女儿五岁了").',
    ],
    summaryVi: 'Bạn đã làm chủ hệ thống số đếm cơ bản, lượng từ cốt lõi 个/本/些 và cách hỏi số lượng, tuổi tác.',
    completionCriteriaVi: 'Hoàn thành bài tập sắp xếp câu, chọn lượng từ và nghe hiểu Bài 4.',
    vocabIds: [
      'voc-hsk1-61', 'voc-hsk1-62', 'voc-hsk1-63', 'voc-hsk1-64', 'voc-hsk1-65', 'voc-hsk1-66',
      'voc-hsk1-67', 'voc-hsk1-68', 'voc-hsk1-69', 'voc-hsk1-70', 'voc-hsk1-71', 'voc-hsk1-72',
      'voc-hsk1-73', 'voc-hsk1-74', 'voc-hsk1-75', 'voc-hsk1-76', 'voc-hsk1-77',
    ],
    exerciseIds: ['ex-sent-31', 'ex-sent-32', 'ex-sent-33', 'ex-sent-35', 'ex-hsk1-l04', 'ex-hsk1-g04'],
  },
  {
    id: 'lesson-hsk1-5',
    levelId: 'hsk-1',
    order: 15,
    titleVi: 'Bài HSK 1.5: Thời gian, Ngày tháng, Giờ giấc & Vị trí Trạng ngữ thời gian',
    subtitleVi: 'Quy tắc Lớn → Nhỏ (Năm-Tháng-Ngày-Buổi-Giờ) và 2 vị trí hợp lệ của trạng ngữ thời gian',
    status: 'available',
    objectivesVi: [
      'Nói năm (年), tháng (月), ngày (号), thứ (星期), buổi (上午/中午/下午), giờ (点) và phút (分钟).',
      'Áp dụng chuẩn trật tự Lớn → Nhỏ cho mọi cụm thời gian.',
      'Đặt trạng ngữ thời gian đúng vị trí trong câu (đầu câu hoặc ngay sau chủ ngữ, tuyệt đối không cuối câu).',
    ],
    sections: [
      {
        headingVi: '1. Trật tự thời gian: Luôn từ LỚN đến NHỎ',
        bodyVi:
          'Ngược hoàn toàn với tiếng Việt ("8 giờ sáng ngày 10 tháng 9"), tiếng Trung luôn xếp từ đơn vị lớn nhất xuống nhỏ nhất: 年 (năm) → 月 (tháng) → 号 (ngày) → 星期 (thứ) → 上午/中午/下午 (buổi) → 点 (giờ) → 分钟 (phút).',
        examples: [
          { hanzi: '今天九月八号，星期二。', pinyin: 'Jīntiān jiǔ yuè bā hào, xīngqī’èr.', meaningVi: 'Hôm nay là thứ Ba, ngày 8 tháng 9.' },
          { hanzi: '现在上午十点。', pinyin: 'Xiànzài shàngwǔ shí diǎn.', meaningVi: 'Bây giờ là 10 giờ sáng.' },
        ],
      },
      {
        headingVi: '2. Hai vị trí hợp lệ của trạng ngữ thời gian',
        bodyVi:
          'Trạng ngữ thời gian (今天, 明天, 昨天, 每天 [bổ trợ], 上午八点) BẮT BUỘC đứng trước động từ: (1) Trước chủ ngữ, hoặc (2) Ngay sau chủ ngữ. Cả hai đều chuẩn ngữ pháp!',
        examples: [
          { hanzi: '明天我去学校。 / 我明天去学校。', pinyin: 'Míngtiān wǒ qù xuéxiào. / Wǒ míngtiān qù xuéxiào.', meaningVi: 'Ngày mai tôi đi đến trường.' },
          { hanzi: '你什么时候回家？', pinyin: 'Nǐ shénme shíhou huí jiā?', meaningVi: 'Khi nào bạn về nhà?' },
        ],
      },
    ],
    commonMistakesVi: [
      'Đặt từ chỉ thời gian ở cuối câu theo thói quen tiếng Việt (sai: "我学习汉语今天").',
      'Xếp ngày trước tháng (sai: "八号九月" — đúng phải là "九月八号").',
      'Nhầm lẫn thứ trong tuần: 星期一 là Thứ Hai (không phải Thứ Một), 星期六 là Thứ Bảy!',
    ],
    summaryVi: 'Bạn đã nắm chắc cách nói ngày tháng, giờ giấc và hai vị trí hợp lệ của trạng ngữ thời gian.',
    completionCriteriaVi: 'Hoàn thành toàn bộ bài tập sắp xếp câu thời gian và bài nghe ngày tháng của Bài 5.',
    vocabIds: [
      'voc-hsk1-28', 'voc-hsk1-29', 'voc-hsk1-30', 'voc-hsk1-78', 'voc-hsk1-79', 'voc-hsk1-80',
      'voc-hsk1-81', 'voc-hsk1-82', 'voc-hsk1-83', 'voc-hsk1-84', 'voc-hsk1-85', 'voc-hsk1-86',
      'voc-hsk1-87', 'voc-hsk1-88', 'voc-hsk1-89',
    ],
    exerciseIds: ['ex-sent-01', 'ex-sent-04', 'ex-sent-38', 'ex-sent-42', 'ex-hsk1-l05', 'ex-hsk1-g05'],
  },
  {
    id: 'lesson-hsk1-6',
    levelId: 'hsk-1',
    order: 16,
    titleVi: 'Bài HSK 1.6: Trường học, Lớp học & Kỹ năng Nghe - Nói - Đọc - Viết',
    subtitleVi: 'Bộ tứ động từ học tập 听, 说, 读, 写, 看书 và cấu trúc học tập ở trường',
    status: 'available',
    objectivesVi: [
      'Làm chủ 12 từ vựng học đường cốt lõi (学校, 学生, 老师, 汉语, 学习, 书, 字, 看, 听, 说, 读, 写).',
      'Phân biệt chính xác sắc thái giữa 看 (đọc/xem bằng mắt) và 读 (đọc thành tiếng).',
      'Ghép được cụm danh từ học tập đúng trật tự định ngữ (汉语书, 汉语老师, 汉字).',
    ],
    sections: [
      {
        headingVi: '1. Bộ tứ kỹ năng ngôn ngữ: 听 - 说 - 读 - 写',
        bodyVi:
          'Bốn động từ trọng tâm khi học tiếng Trung: 听 (nghe), 说 (nói), 读 (đọc thành tiếng), 写 (viết). Khi nói đọc sách bằng mắt hằng ngày, dùng cụm 看书 (kàn shū).',
        examples: [
          { hanzi: '老师读，学生听。', pinyin: 'Lǎoshī dú, xuésheng tīng.', meaningVi: 'Cô giáo đọc, học sinh nghe.' },
          { hanzi: '这个字怎么读？怎么写？', pinyin: 'Zhège zì zěnme dú? Zěnme xiě?', meaningVi: 'Chữ này đọc thế nào? Viết thế nào?' },
        ],
      },
      {
        headingVi: '2. Định ngữ đứng TRƯỚC danh từ trung tâm',
        bodyVi:
          'Mọi thành phần bổ nghĩa trong tiếng Trung đều đặt trước danh từ chính: 汉语 (tiếng Trung) + 老师 (giáo viên) → 汉语老师; 中国 (Trung Quốc) + 书 (sách) → 中国书.',
        examples: [
          { hanzi: '我在学校学习汉语。', pinyin: 'Wǒ zài xuéxiào xuéxí Hànyǔ.', meaningVi: 'Tôi học tiếng Trung ở trường.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Đảo ngược định ngữ theo tiếng Việt (sai: "书汉语" — đúng: "汉语书").',
      'Dùng 读 để nói "xem phim/xem tivi" — phải dùng 看 (看电影, 看电视).',
    ],
    summaryVi: 'Bạn đã nắm vững từ vựng lớp học, 4 kỹ năng 听/说/读/写 và quy tắc đặt định ngữ trước danh từ.',
    completionCriteriaVi: 'Hoàn thành bài tập ghép câu và nghe hiểu của Bài 6.',
    vocabIds: [
      'voc-hsk1-12', 'voc-hsk1-13', 'voc-hsk1-17', 'voc-hsk1-18', 'voc-hsk1-19', 'voc-hsk1-20',
      'voc-hsk1-90', 'voc-hsk1-91', 'voc-hsk1-92', 'voc-hsk1-93', 'voc-hsk1-94', 'voc-hsk1-95',
    ],
    exerciseIds: ['ex-sent-47', 'ex-sent-48', 'ex-sent-49', 'ex-sent-52', 'ex-hsk1-l06', 'ex-hsk1-g06'],
  },
  {
    id: 'lesson-hsk1-7',
    levelId: 'hsk-1',
    order: 17,
    titleVi: 'Bài HSK 1.7: Công việc, Nghề nghiệp, Bệnh viện & Xưng hô lịch sự',
    subtitleVi: 'Nói về nghề nghiệp, nơi làm việc (在...工作), bác sĩ/bệnh viện và họ + 先生/小姐',
    status: 'available',
    objectivesVi: [
      'Sử dụng thành thạo 工作 (làm việc/công việc), 医生, 医院, 电脑, 做 và cách xưng hô 王先生, 李小姐.',
      'Hiểu từ bổ trợ 电话 (điện thoại) và phân biệt với mục từ chính thức 打电话 (Bài 14).',
      'Đặt cụm nơi chốn 在 + Địa điểm TRƯỚC động từ 工作.',
    ],
    sections: [
      {
        headingVi: '1. Nói nghề nghiệp & Nơi làm việc (在 + Địa điểm + 工作)',
        bodyVi:
          '工作 vừa là danh từ ("công việc": 做什么工作？) vừa là động từ ("làm việc": 在医院工作). Lưu ý: nơi chốn 在医院 luôn đứng TRƯỚC động từ 工作.',
        examples: [
          { hanzi: '我爸爸在医院工作，他是医生。', pinyin: 'Wǒ bàba zài yīyuàn gōngzuò, tā shì yīshēng.', meaningVi: 'Bố tôi làm việc ở bệnh viện, bố là bác sĩ.' },
          { hanzi: '你做什么工作？', pinyin: 'Nǐ zuò shénme gōngzuò?', meaningVi: 'Bạn làm công việc gì?' },
        ],
      },
      {
        headingVi: '2. Xưng hô lịch sự: Họ + 先生 / 小姐',
        bodyVi:
          'Trong tiếng Trung, họ luôn đứng TRƯỚC chức danh hoặc danh xưng: 王先生 (Ông Vương), 李小姐 (Cô Lý), 张老师 (Thầy/Cô Trương).',
        examples: [
          { hanzi: '李小姐在北京工作。', pinyin: 'Lǐ xiǎojiě zài Běijīng gōngzuò.', meaningVi: 'Cô Lý làm việc ở Bắc Kinh.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Đặt 在医院 sau động từ 工作 theo tiếng Việt (sai: "我工作在医院" — đúng: "我在医院工作").',
      'Đặt 先生/小姐 trước họ (sai: "先生王" — đúng: "王先生").',
    ],
    summaryVi: 'Bạn đã biết hỏi nghề nghiệp, nói nơi làm việc chuẩn trật tự và xưng hô lịch sự nơi công sở.',
    completionCriteriaVi: 'Hoàn thành bài tập sắp xếp câu, ngữ pháp và nghe hiểu Bài 7.',
    vocabIds: [
      'voc-hsk1-26', 'voc-hsk1-27', 'voc-hsk1-54', 'voc-hsk1-55',
      'voc-hsk1-96', 'voc-hsk1-97', 'voc-hsk1-98', 'voc-hsk1-104',
    ],
    exerciseIds: ['ex-sent-53', 'ex-sent-54', 'ex-sent-55', 'ex-sent-56', 'ex-hsk1-l07', 'ex-hsk1-g07'],
  },
  {
    id: 'lesson-hsk1-8',
    levelId: 'hsk-1',
    order: 18,
    titleVi: 'Bài HSK 1.8: Ẩm thực, Đồ uống & Gọi món tại Nhà hàng',
    subtitleVi: 'Từ vựng đồ ăn thức uống (吃, 喝, 茶, 水, 米饭, 菜, 水果, 苹果, 杯子, 饭店) và 一点儿',
    status: 'available',
    objectivesVi: [
      'Nắm vững 11 từ vựng ẩm thực và nhà hàng chuẩn HSK 1.',
      'Dùng chính xác 一点儿 (yìdiǎnr - một chút) trước danh từ khi gọi đồ ăn/uống.',
      'Kết hợp Thời gian + Nơi chốn (在饭店) + Hành động (吃中国菜) trong cùng một câu.',
    ],
    sections: [
      {
        headingVi: '1. Ăn uống hằng ngày & Cấu tạo từ ghép ẩm thực',
        bodyVi:
          'Nhiều từ ăn uống ghép rất trực quan: 米 (gạo) + 饭 (cơm) → 米饭; 水 (nước) + 果 (quả) → 水果 (hoa quả); 饭 (cơm) + 店 (tiệm) → 饭店 (nhà hàng/khách sạn).',
        examples: [
          { hanzi: '她喜欢喝中国茶，吃中国菜。', pinyin: 'Tā xǐhuan hē Zhōngguó chá, chī Zhōngguó cài.', meaningVi: 'Cô ấy thích uống trà Trung Quốc, ăn món Trung Quốc.' },
          { hanzi: '今天中午我们在饭店吃米饭。', pinyin: 'Jīntiān zhōngwǔ wǒmen zài fàndiàn chī mǐfàn.', meaningVi: 'Trưa hôm nay chúng tôi ăn cơm ở nhà hàng.' },
        ],
      },
      {
        headingVi: '2. Cách dùng lịch sự của 一点儿 (yìdiǎnr)',
        bodyVi:
          'Đặt 一点儿 ngay trước danh từ không đếm được hoặc danh từ chung (喝一点儿水, 吃一点儿水果) giúp câu đề nghị nghe nhẹ nhàng và tự nhiên hơn nhiều.',
        examples: [
          { hanzi: '我想喝一点儿水，吃一点儿苹果。', pinyin: 'Wǒ xiǎng hē yìdiǎnr shuǐ, chī yìdiǎnr píngguǒ.', meaningVi: 'Tôi muốn uống một chút nước và ăn một chút táo.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Đặt 一点儿 sau danh từ (sai: "喝水一点儿" — đúng: "喝一点儿水").',
      'Nhầm 菜 chỉ có nghĩa "rau": trong giao tiếp, 菜 còn có nghĩa chung là "món ăn" (中国菜 = món ăn Trung Quốc).',
    ],
    summaryVi: 'Bạn đã tự tin gọi đồ ăn, đồ uống, nói về sở thích ẩm thực và dùng chính xác 一点儿.',
    completionCriteriaVi: 'Hoàn thành bài tập gọi món, câu liên động và bài nghe hiểu Bài 8.',
    vocabIds: [
      'voc-hsk1-21', 'voc-hsk1-22', 'voc-hsk1-23', 'voc-hsk1-24', 'voc-hsk1-25', 'voc-hsk1-105',
      'voc-hsk1-106', 'voc-hsk1-107', 'voc-hsk1-108', 'voc-hsk1-109', 'voc-hsk1-110',
    ],
    exerciseIds: ['ex-sent-06', 'ex-sent-07', 'ex-sent-59', 'ex-sent-60', 'ex-hsk1-l08', 'ex-hsk1-g08'],
  },
  {
    id: 'lesson-hsk1-9',
    levelId: 'hsk-1',
    order: 19,
    titleVi: 'Bài HSK 1.9: Mua sắm, Hỏi giá (多少, 钱, 块) & Mô tả (这/那, 大/小, 漂亮)',
    subtitleVi: 'Đi cửa hàng mua đồ, hỏi và trả lời giá tiền, chỉ vật gần/xa và câu vị ngữ tính từ',
    status: 'available',
    objectivesVi: [
      'Hỏi giá và hiểu giá tiền bằng 多少钱 và đơn vị 块 (kuài).',
      'Phân biệt đại từ chỉ định 这 (này - gần) với 那 (kia - xa) và tính từ đối lập 大 / 小.',
      'Nắm chắc quy tắc câu vị ngữ tính từ với 很 (KHÔNG dùng 是 trước tính từ).',
    ],
    sections: [
      {
        headingVi: '1. Hỏi giá với 多少钱 & Báo giá với 块 (kuài)',
        bodyVi:
          'Khác với 几 (hỏi số nhỏ < 10 và bắt buộc có lượng từ), 多少 hỏi số lượng bất kỳ hoặc lớn hơn 10 và có thể bỏ lượng từ: 这个杯子多少钱？ Trả lời dùng Số + 块 (+ 钱): 二十块钱 (20 tệ).',
        examples: [
          { hanzi: '这个杯子多少钱？— 十五块钱。', pinyin: 'Zhège bēizi duōshao qián? — Shíwǔ kuài qián.', meaningVi: 'Cái cốc này bao nhiêu tiền? — 15 tệ.' },
          { hanzi: '下午我去商店买东西。', pinyin: 'Xiàwǔ wǒ qù shāngdiàn mǎi dōngxi.', meaningVi: 'Buổi chiều tôi đi cửa hàng mua đồ.' },
        ],
      },
      {
        headingVi: '2. Câu vị ngữ tính từ (Chủ ngữ + 很 + Tính từ)',
        bodyVi:
          'Trong câu khẳng định có tính từ làm vị ngữ (大, 小, 漂亮, 好), tiếng Trung dùng phó từ 很 làm cầu nối tự nhiên và KHÔNG dùng 是. Lưu ý 东西 (đồ đạc) đọc thanh nhẹ ở âm tiết thứ hai: dōngxi.',
        examples: [
          { hanzi: '这个苹果很大，那个苹果很小。', pinyin: 'Zhège píngguǒ hěn dà, nàge píngguǒ hěn xiǎo.', meaningVi: 'Quả táo này rất lớn, quả táo kia rất nhỏ.' },
          { hanzi: '这件衣服很漂亮。', pinyin: 'Zhè jiàn yīfu hěn piàoliang.', meaningVi: 'Bộ quần áo này rất đẹp.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Dùng 是 trước tính từ (sai: "这个杯子是漂亮" — đúng: "这个杯子很漂亮").',
      'Nhầm 买 (mǎi - thanh 3, mua) với 卖 (mài - thanh 4, bán — HSK 2).',
    ],
    summaryVi: 'Bạn đã biết mua sắm cơ bản, hỏi giá tiền bằng 多少钱 và miêu tả đồ vật bằng 这/那, 大/小, 漂亮.',
    completionCriteriaVi: 'Hoàn thành bài tập mua sắm, đặt câu tính từ và bài nghe hiểu Bài 9.',
    vocabIds: [
      'voc-hsk1-111', 'voc-hsk1-112', 'voc-hsk1-113', 'voc-hsk1-114', 'voc-hsk1-115', 'voc-hsk1-116',
      'voc-hsk1-117', 'voc-hsk1-118', 'voc-hsk1-119', 'voc-hsk1-120', 'voc-hsk1-121', 'voc-hsk1-122',
    ],
    exerciseIds: ['ex-sent-66', 'ex-sent-67', 'ex-sent-68', 'ex-sent-70', 'ex-hsk1-l09', 'ex-hsk1-g09'],
  },
  {
    id: 'lesson-hsk1-10',
    levelId: 'hsk-1',
    order: 20,
    titleVi: 'Bài HSK 1.10: Vị trí, Phương hướng & Cấu trúc 在 / 有',
    subtitleVi: 'Hỏi vị trí với 在哪儿, phương vị từ 上/下/里/前面/后面, đồ vật 桌子/椅子 và cư trú 住',
    status: 'available',
    objectivesVi: [
      'Hỏi và chỉ vị trí chính xác bằng 在 (ở tại) + Danh từ + Phương vị từ (上, 下, 里, 前面, 后面).',
      'Phân biệt câu chỉ vị trí (A 在 B) và câu tồn tại (Vị trí + 有 + Vật).',
      'Nói nơi cư trú bằng cụm cố định 住在 + Địa điểm.',
    ],
    sections: [
      {
        headingVi: '1. Phương vị từ đứng SAU danh từ (ngược tiếng Việt)',
        bodyVi:
          'Tiếng Việt nói "trên bàn", "dưới ghế", "trong cốc", "phía trước trường"; tiếng Trung bắt buộc đảo danh từ lên trước: 桌子上 (trên bàn), 椅子下面 (dưới ghế), 杯子里 (trong cốc), 学校前面 (phía trước trường).',
        examples: [
          { hanzi: '汉语书在桌子上。', pinyin: 'Hànyǔ shū zài zhuōzi shàng.', meaningVi: 'Sách tiếng Trung ở trên bàn.' },
          { hanzi: '小猫在哪儿？— 在椅子下面。', pinyin: 'Xiǎo māo zài nǎr? — Zài yǐzi xiàmian.', meaningVi: 'Con mèo nhỏ ở đâu? — Ở dưới ghế.' },
        ],
      },
      {
        headingVi: '2. Câu tồn tại (Vị trí + 有 + Vật) & Cụm 住在',
        bodyVi:
          'Khi muốn nói "Ở vị trí X có vật Y", đặt vị trí làm chủ ngữ rồi đến 有 + vật. Với động từ 住 (sống/ở), dùng 住在 + Địa điểm.',
        examples: [
          { hanzi: '学校前面有一个商店。', pinyin: 'Xuéxiào qiánmian yǒu yí gè shāngdiàn.', meaningVi: 'Phía trước trường học có một cửa hàng.' },
          { hanzi: '我住在北京。', pinyin: 'Wǒ zhù zài Běijīng.', meaningVi: 'Tôi sống ở Bắc Kinh.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Đặt phương vị từ trước danh từ theo tiếng Việt (sai: "上桌子" — đúng: "桌子上").',
      'Dùng 在 ở trước 住 (nên dùng chuẩn "我住在北京").',
    ],
    summaryVi: 'Bạn đã làm chủ cách hỏi đáp vị trí, phương hướng và diễn tả sự tồn tại của sự vật trong không gian.',
    completionCriteriaVi: 'Hoàn thành bài tập vị trí, phương vị từ và bài nghe hiểu Bài 10.',
    vocabIds: [
      'voc-hsk1-123', 'voc-hsk1-124', 'voc-hsk1-125', 'voc-hsk1-126', 'voc-hsk1-127',
      'voc-hsk1-128', 'voc-hsk1-129', 'voc-hsk1-130', 'voc-hsk1-131', 'voc-hsk1-132',
    ],
    exerciseIds: ['ex-sent-73', 'ex-sent-74', 'ex-sent-75', 'ex-sent-77', 'ex-hsk1-l10', 'ex-hsk1-g10'],
  },
  {
    id: 'lesson-hsk1-11',
    levelId: 'hsk-1',
    order: 21,
    titleVi: 'Bài HSK 1.11: Di chuyển, Phương tiện giao thông & Câu hỏi 怎么',
    subtitleVi: 'Động từ hướng đi 来/去/回, đi phương tiện 坐/开 (出租车, 飞机) và câu liên động',
    status: 'available',
    objectivesVi: [
      'Phân biệt hướng di chuyển của 去 (đi xa người nói), 来 (đến gần người nói) và 回 (trở về).',
      'Dùng 怎么 + Động từ để hỏi phương tiện hoặc cách thức làm một việc.',
      'Đặt cụm phương tiện (坐飞机, 坐出租车) TRƯỚC hành động đến nơi (去北京, 回家).',
    ],
    sections: [
      {
        headingVi: '1. Hỏi phương tiện bằng 怎么 (zěnme) + Động từ',
        bodyVi:
          '怎么 đứng ngay trước động từ chính để hỏi "làm thế nào / đi bằng cách nào": 你怎么去北京？ (Bạn đi Bắc Kinh bằng cách nào?), 这个字怎么写？ (Chữ này viết thế nào?).',
        examples: [
          { hanzi: '你怎么去北京？— 我坐飞机去。', pinyin: 'Nǐ zěnme qù Běijīng? — Wǒ zuò fēijī qù.', meaningVi: 'Bạn đi Bắc Kinh bằng gì? — Tôi đi máy bay.' },
        ],
      },
      {
        headingVi: '2. Câu liên động chỉ phương tiện: 坐 + Phương tiện + 去/回 + Nơi chốn',
        bodyVi:
          'Khác với tiếng Việt ("về nhà bằng taxi"), tiếng Trung diễn tả trình tự thời gian tự nhiên: lên phương tiện trước rồi mới tới đích → 坐出租车回家. Phân biệt 坐 (ngồi làm hành khách) với 开 (tự lái xe).',
        examples: [
          { hanzi: '我们坐出租车回家。', pinyin: 'Wǒmen zuò chūzūchē huí jiā.', meaningVi: 'Chúng tôi đi taxi về nhà.' },
          { hanzi: '我爸爸会开出租车。', pinyin: 'Wǒ bàba huì kāi chūzūchē.', meaningVi: 'Bố tôi biết lái taxi.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Đặt phương tiện ở cuối câu như tiếng Việt (sai: "我去北京坐飞机" — đúng: "我坐飞机去北京").',
      'Dùng nhầm 来 và 去 khi nói về vị trí hiện tại của người nói.',
    ],
    summaryVi: 'Bạn đã biết hỏi đường/phương tiện bằng 怎么 và nói các câu di chuyển liên động chuẩn tự nhiên.',
    completionCriteriaVi: 'Hoàn thành bài tập sắp xếp câu phương tiện và nghe hiểu Bài 11.',
    vocabIds: [
      'voc-hsk1-33', 'voc-hsk1-133', 'voc-hsk1-134', 'voc-hsk1-135',
      'voc-hsk1-136', 'voc-hsk1-137', 'voc-hsk1-138', 'voc-hsk1-139',
    ],
    exerciseIds: ['ex-sent-05', 'ex-sent-80', 'ex-sent-81', 'ex-sent-82', 'ex-hsk1-l11', 'ex-hsk1-g11'],
  },
  {
    id: 'lesson-hsk1-12',
    levelId: 'hsk-1',
    order: 22,
    titleVi: 'Bài HSK 1.12: Thời tiết, Đánh giá 怎么样, 很, 太...了 & Cơ bản về 了',
    subtitleVi: 'Hỏi tình hình thời tiết, cảm thán với 太...了 và bước đầu hiểu trợ từ 了',
    status: 'available',
    objectivesVi: [
      'Hỏi và nhận xét thời tiết bằng 天气, 冷, 热, 下雨 và đại từ 怎么样.',
      'Sử dụng thành thạo cấu trúc cảm thán 太 + Tính từ + 了 (quá... rồi!).',
      'Hiểu 2 chức năng cơ bản nhất của 了 ở HSK 1: sự biến đổi trạng thái (下雨了) và hành động đã hoàn thành (买了).',
    ],
    sections: [
      {
        headingVi: '1. Hỏi đánh giá với 怎么样 & Cảm thán với 太...了',
        bodyVi:
          '怎么样 (thế nào?) đặt ở cuối câu để hỏi nhận xét/tình trạng: 今天天气怎么样？ Để cảm thán mức độ cao, kẹp tính từ vào giữa 太...了: 太热了！(Nóng quá!), 太好了！(Tuyệt quá!). Phủ định dùng 不 + Tính từ (不冷, 不热).',
        examples: [
          { hanzi: '今天北京天气怎么样？— 太冷了！', pinyin: 'Jīntiān Běijīng tiānqì zěnmeyàng? — Tài lěng le!', meaningVi: 'Thời tiết Bắc Kinh hôm nay thế nào? — Lạnh quá!' },
          { hanzi: '今天天气不冷也不热，很好。', pinyin: 'Jīntiān tiānqì bù lěng yě bú rè, hěn hǎo.', meaningVi: 'Thời tiết hôm nay không lạnh cũng không nóng, rất đẹp.' },
        ],
      },
      {
        headingVi: '2. Hai cách dùng cốt lõi của 了 (le) trong HSK 1',
        bodyVi:
          '(1) 了 cuối câu chỉ trạng thái mới xuất hiện: 下雨了 (Trời đổ mưa rồi), 五岁了 (Đã 5 tuổi rồi). (2) 了 ngay sau động từ chỉ hành động đã hoàn thành: 我买了一些苹果 (Tôi đã mua một ít táo). Lưu ý: khi phủ định việc chưa xảy ra dùng 没, và BỎ 了!',
        examples: [
          { hanzi: '下雨了，明天也会下雨吗？', pinyin: 'Xià yǔ le, míngtiān yě huì xià yǔ ma?', meaningVi: 'Mưa rồi, ngày mai có mưa nữa không?' },
        ],
      },
    ],
    commonMistakesVi: [
      'Nhầm 怎么 (hỏi cách làm, trước động từ) với 怎么样 (hỏi tình trạng/đánh giá, cuối câu).',
      'Dùng đồng thời 没 và 了 trong câu phủ định (sai: "我没买了" — đúng: "我没买").',
    ],
    summaryVi: 'Bạn đã biết trò chuyện về thời tiết, cảm thán tự nhiên bằng 太...了 và dùng đúng 了 cơ bản.',
    completionCriteriaVi: 'Hoàn thành bài tập sắp xếp câu, phân biệt 怎么样 và bài nghe thời tiết Bài 12.',
    vocabIds: [
      'voc-hsk1-140', 'voc-hsk1-141', 'voc-hsk1-142', 'voc-hsk1-143',
      'voc-hsk1-144', 'voc-hsk1-145', 'voc-hsk1-146', 'voc-hsk1-147',
    ],
    exerciseIds: ['ex-sent-86', 'ex-sent-87', 'ex-sent-89', 'ex-sent-90', 'ex-hsk1-l12', 'ex-hsk1-g12'],
  },
  {
    id: 'lesson-hsk1-13',
    levelId: 'hsk-1',
    order: 23,
    titleVi: 'Bài HSK 1.13: Động từ năng nguyện (会, 能, 想) & Sở thích, Cảm xúc (喜欢, 爱, 高兴)',
    subtitleVi: 'Phân biệt chính xác 会 (kỹ năng/sẽ) với 能 (có thể/được phép), và hai nghĩa của 想',
    status: 'available',
    objectivesVi: [
      'Phân biệt rạch ròi 3 động từ năng nguyện cốt lõi HSK 1: 会, 能, 想.',
      'Phân biệt hai nghĩa của 想: "muốn" (trước động từ) và "nhớ" (trước danh từ).',
      'Diễn đạt cảm xúc, sở thích tự nhiên với 喜欢, 爱, 高兴.',
    ],
    sections: [
      {
        headingVi: '1. Phân biệt bộ ba năng nguyện: 会 (huì) · 能 (néng) · 想 (xiǎng)',
        bodyVi:
          '• 会: Kỹ năng qua học tập (我会说汉语, 会做菜) hoặc dự đoán "sẽ" (明天会下雨).\n• 能: Có thể về điều kiện khách quan hoặc xin phép lịch sự (我能坐这儿吗？, 下雨了不能去).\n• 想 + Động từ: Mong muốn làm gì (我想喝茶); 想 + Danh từ: Nhớ ai/nhớ nhà (我很想家).',
        examples: [
          { hanzi: '我会说一点儿汉语。', pinyin: 'Wǒ huì shuō yìdiǎnr Hànyǔ.', meaningVi: 'Tôi biết nói một chút tiếng Trung.' },
          { hanzi: '我能坐这儿吗？— 请坐！', pinyin: 'Wǒ néng zuò zhèr ma? — Qǐng zuò!', meaningVi: 'Tôi có thể ngồi đây không? — Xin mời ngồi!' },
        ],
      },
      {
        headingVi: '2. Sở thích & Tình cảm: 喜欢, 爱, 高兴',
        bodyVi:
          '喜欢 (thích) có thể đi với cả danh từ và động từ (喜欢茶, 喜欢看书). 爱 (yêu) diễn tả tình cảm sâu sắc hơn. 高兴 (vui mừng) là tính từ nên đi cùng 很: 认识你我很高兴.',
        examples: [
          { hanzi: '认识你我很高兴！', pinyin: 'Rènshi nǐ wǒ hěn gāoxìng!', meaningVi: 'Rất vui được làm quen với bạn!' },
          { hanzi: '我爱我爸爸和妈妈。', pinyin: 'Wǒ ài wǒ bàba hé māma.', meaningVi: 'Tôi yêu bố và mẹ của tôi.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Dùng 认识 (quen biết người/chữ) thay cho 会 (biết kỹ năng như nói tiếng Trung, nấu ăn).',
      'Quên biến điệu 不会 đọc là bú huì (vì 会 mang thanh 4).',
    ],
    summaryVi: 'Bạn đã làm chủ nhóm động từ năng nguyện quan trọng nhất của HSK 1 cùng cách bày tỏ cảm xúc, sở thích.',
    completionCriteriaVi: 'Hoàn thành bài tập phân biệt 会/能/想 và nghe hiểu Bài 13.',
    vocabIds: [
      'voc-hsk1-34', 'voc-hsk1-45', 'voc-hsk1-102', 'voc-hsk1-103', 'voc-hsk1-148', 'voc-hsk1-149',
    ],
    exerciseIds: ['ex-sent-92', 'ex-sent-93', 'ex-sent-94', 'ex-sent-95', 'ex-hsk1-l13', 'ex-hsk1-g13'],
  },
  {
    id: 'lesson-hsk1-14',
    levelId: 'hsk-1',
    order: 24,
    titleVi: 'Bài HSK 1.14: Sinh hoạt hằng ngày, Điện thoại, Giải trí & Thú cưng',
    subtitleVi: 'Thì tiếp diễn 在...呢, gọi điện thoại 打电话, xem tivi/phim, bổ ngữ kết quả 看见 và phủ định 不 vs 没',
    status: 'available',
    objectivesVi: [
      'Hoàn thiện 7 từ vựng chính thức cuối cùng của danh mục 150 từ HSK 1 (打电话, 电视, 电影, 看见, 猫, 狗, 睡觉).',
      'Diễn đạt hành động đang diễn ra bằng 在 + Động từ (+ 呢).',
      'Tổng hợp ranh giới phủ định 不 (hiện tại/thói quen/ý muốn/tính từ) và 没 (quá khứ/sở hữu/kết quả 看见).',
    ],
    sections: [
      {
        headingVi: '1. Hành động đang diễn ra: 在 + Động từ (+ 呢)',
        bodyVi:
          'Đặt 在 ngay trước động từ (có thể thêm trợ từ ngữ khí 呢 ở cuối câu) để nói ai đó ĐANG làm việc gì: 你在做什么呢？ — 我在看电视呢。',
        examples: [
          { hanzi: '喂，你在做什么呢？— 我在看电视呢。', pinyin: 'Wèi, nǐ zài zuò shénme ne? — Wǒ zài kàn diànshì ne.', meaningVi: 'Alo, bạn đang làm gì thế? — Mình đang xem tivi.' },
          { hanzi: '小猫在椅子上睡觉。', pinyin: 'Xiǎo māo zài yǐzi shàng shuìjiào.', meaningVi: 'Con mèo nhỏ đang ngủ trên ghế.' },
        ],
      },
      {
        headingVi: '2. Tổng kết đối chiếu Phủ định 不 vs 没',
        bodyVi:
          '• Dùng 不: phủ định 是 (不是), tính từ (不冷, 不热), thói quen/ý muốn/tương lai (不喝茶, 不去学校, 不会).\n• Dùng 没: phủ định sở hữu 有 (没有), hành động quá khứ chưa xảy ra (昨天没去), và bổ ngữ kết quả 看见 (没看见).',
        examples: [
          { hanzi: '我没看见小狗，昨天它在家睡觉。', pinyin: 'Wǒ méi kànjiàn xiǎo gǒu, zuótiān tā zài jiā shuìjiào.', meaningVi: 'Tôi không nhìn thấy con chó nhỏ, hôm qua nó ngủ ở nhà.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Nói "不看见" thay vì "没看见" khi báo không nhìn thấy vật gì.',
      'Quên đối tượng khi gọi điện: dùng 给 + Người + 打电话 (给妈妈打电话) hoặc đứng độc lập 打电话.',
    ],
    summaryVi: 'Chúc mừng! Đến hết Bài 14, bạn đã tiếp cận 100% trọn vẹn 150 từ vựng chính thức của chuẩn HSK 1 (2.0)!',
    completionCriteriaVi: 'Hoàn thành bài tập thì tiếp diễn, 没看见 và bài nghe hiểu Bài 14.',
    vocabIds: [
      'voc-hsk1-99', 'voc-hsk1-100', 'voc-hsk1-101', 'voc-hsk1-150', 'voc-hsk1-151', 'voc-hsk1-152', 'voc-hsk1-153',
    ],
    exerciseIds: ['ex-sent-98', 'ex-sent-99', 'ex-sent-100', 'ex-sent-101', 'ex-hsk1-l14', 'ex-hsk1-g14'],
  },
  {
    id: 'lesson-hsk1-15',
    levelId: 'hsk-1',
    order: 25,
    titleVi: 'Bài HSK 1.15: Tổng ôn HSK 1 Toàn diện (150 từ & 15 cấu trúc cốt lõi)',
    subtitleVi: 'Hệ thống hóa trật tự câu vàng HSK 1, bẫy ngữ pháp người Việt hay gặp và chuẩn bị làm 3 Bài kiểm tra',
    status: 'available',
    objectivesVi: [
      'Hệ thống hóa công thức trật tự câu hoàn chỉnh: [Thời gian] + Chủ ngữ + [Thời gian] + 在 Địa điểm + Phương tiện + Động từ + Tân ngữ.',
      'Ôn tập tổng hợp 4 nhóm từ dễ nhầm nhất: 哪/那, 几/多少, 不/没, 会/能/想.',
      'Sẵn sàng bước vào 3 Bài kiểm tra thực hành HSK 1 toàn diện trong mục Kiểm tra.',
    ],
    sections: [
      {
        headingVi: '1. Công thức trật tự câu chuẩn HSK 1',
        bodyVi:
          'Ghi nhớ khung câu bất biến sau đây sẽ giúp bạn dịch đúng 95% câu sơ cấp:\n[Thời gian] + Chủ ngữ + [Thời gian] + Phó từ (都/很/不/没) + Năng nguyện (会/能/想) + Nơi chốn (在...) + Phương tiện (坐...) + Động từ + Tân ngữ (+ 了/吗/呢).',
        examples: [
          { hanzi: '我明天上午在学校学习汉语。', pinyin: 'Wǒ míngtiān shàngwǔ zài xuéxiào xuéxí Hànyǔ.', meaningVi: 'Sáng mai tôi học tiếng Trung ở trường.' },
          { hanzi: '现在不下雨，我们去商店买苹果。', pinyin: 'Xiànzài bú xià yǔ, wǒmen qù shāngdiàn mǎi píngguǒ.', meaningVi: 'Bây giờ trời không mưa, chúng tôi đi cửa hàng mua táo.' },
        ],
      },
      {
        headingVi: '2. Bảng đối chiếu nhanh 4 cặp dễ nhầm của người Việt',
        bodyVi:
          '1) 哪 (nǎ - nào) vs 那 (nà - kia).\n2) 几 (hỏi < 10, BẮT BUỘC lượng từ) vs 多少 (hỏi bất kỳ, có thể bỏ lượng từ).\n3) 不 (phủ định 是, tính từ, thói quen, tương lai) vs 没 (phủ định 有, quá khứ, 看见).\n4) Định ngữ & phương vị từ ngược tiếng Việt: 中国茶 (trà Trung Quốc), 桌子上 (trên bàn), 九月八号 (ngày 8 tháng 9).',
        examples: [
          { hanzi: '我的同学会说汉语，很喜欢喝茶。', pinyin: 'Wǒ de tóngxué huì shuō Hànyǔ, hěn xǐhuan hē chá.', meaningVi: 'Bạn học của tôi biết nói tiếng Trung và rất thích uống trà.' },
        ],
      },
    ],
    commonMistakesVi: [
      'Học thuộc mặt chữ rời rạc mà không ghép thành câu có ngữ cảnh — hãy luyện đều Luyện câu, Hội thoại và Ôn tập SRS.',
      'Bỏ qua biến điệu 3+3, 不 và 一 khi đọc thành tiếng khiến giao tiếp thực tế thiếu tự nhiên.',
    ],
    summaryVi: 'Bạn đã hoàn tất toàn bộ 15 bài học nền tảng HSK 1 (2.0)! Bước tiếp theo: thực hành 20 hội thoại và thử sức với 3 Bài kiểm tra HSK 1.',
    completionCriteriaVi: 'Hoàn thành bài tập tổng hợp Bài 15 và đạt từ 80% trở lên trong 3 Bài kiểm tra thực hành HSK 1.',
    vocabIds: [
      'voc-hsk1-31', 'voc-hsk1-56', 'voc-hsk1-57', 'voc-hsk1-60', 'voc-hsk1-89',
      'voc-hsk1-102', 'voc-hsk1-116', 'voc-hsk1-123', 'voc-hsk1-139', 'voc-hsk1-144', 'voc-hsk1-146', 'voc-hsk1-150',
    ],
    exerciseIds: ['ex-sent-09', 'ex-sent-10', 'ex-sent-103', 'ex-sent-104', 'ex-sent-105', 'ex-hsk1-l15', 'ex-hsk1-g15'],
  },
];
