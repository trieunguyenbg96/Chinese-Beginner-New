import {
  HSK1_VOCABULARY,
  OFFICIAL_HSK1_VOCABULARY,
} from '../data/vocabData';
import {
  AlignedSentenceResult,
  AlignedSpeechToken,
  DialogueTurn,
  PronunciationTarget,
  RolePlayPrompt,
  VocabExample,
  VocabularyItem,
} from '../types/curriculum';

interface WordLexiconEntry {
  hanzi: string;
  pinyin: string; // Dictionary Pinyin
  spokenPinyin?: string; // Intrinsic word-level sandhi if fixed expression (e.g. 不客气 -> bú kèqi)
  meaningVi?: string; // Only verified meanings from HSK1_VOCABULARY or existing curriculum glosses
  vocabId?: string;
}

/**
 * Validated word-level lexicon for Hanzi <-> Pinyin bidirectional alignment.
 * - Preserves dictionary Pinyin (never overwrites dictionary tones with tone sandhi).
 * - Treats official HSK 1 multi-character words & fixed expressions as single interactive units.
 * - Avoids over-gluing separate grammatical words (e.g. 他+是, 我+爸爸, 很+好吃, 椅子+上面, 下+个+星期五).
 */
const ALIGNMENT_LEXICON: Record<string, WordLexiconEntry> = {};

// 1. Seed all 150 official HSK 1 words first (highest priority, verified meanings & vocabId)
for (const item of OFFICIAL_HSK1_VOCABULARY) {
  ALIGNMENT_LEXICON[item.hanzi] = {
    hanzi: item.hanzi,
    pinyin: item.pinyin,
    spokenPinyin: item.spokenPinyin,
    meaningVi: item.meaningVi,
    vocabId: item.id,
  };
}

// 2. Seed supplementary words that are single lexical words (excluding 你好 so 你 + 好 align individually as in HSK 1 spec)
for (const item of HSK1_VOCABULARY) {
  if (item.hanzi === '你好') continue;
  if (!ALIGNMENT_LEXICON[item.hanzi]) {
    ALIGNMENT_LEXICON[item.hanzi] = {
      hanzi: item.hanzi,
      pinyin: item.pinyin,
      spokenPinyin: item.spokenPinyin,
      meaningVi: item.meaningVi,
      vocabId: item.id,
    };
  }
}

// 3. Verified lexical words, proper nouns, numbers, and dialogue terms already present in the HSK 1 dialogues
const VERIFIED_DIALOGUE_WORDS: WordLexiconEntry[] = [
  // Multi-character HSK 1 / dialogue lexical compounds
  { hanzi: '请问', pinyin: 'qǐngwèn', meaningVi: 'Xin hỏi' },
  { hanzi: '这个', pinyin: 'zhège', meaningVi: 'cái này / này' },
  { hanzi: '那个', pinyin: 'nàge', meaningVi: 'cái kia / kia' },
  { hanzi: '你们', pinyin: 'nǐmen', meaningVi: 'các bạn' },
  { hanzi: '他们', pinyin: 'tāmen', meaningVi: 'họ / các anh ấy' },
  { hanzi: '她们', pinyin: 'tāmen', meaningVi: 'các cô ấy' },
  { hanzi: '吃饭', pinyin: 'chīfàn', meaningVi: 'ăn cơm' },
  { hanzi: '看书', pinyin: 'kànshū', meaningVi: 'đọc sách' },
  { hanzi: '好吃', pinyin: 'hǎochī', meaningVi: 'ngon' },
  { hanzi: '好看', pinyin: 'hǎokàn', meaningVi: 'đẹp / dễ nhìn' },
  { hanzi: '上面', pinyin: 'shàngmian', meaningVi: 'phía trên / bên trên' },
  { hanzi: '下面', pinyin: 'xiàmian', meaningVi: 'phía dưới / bên dưới' },
  { hanzi: '还是', pinyin: 'háishi', meaningVi: 'hay là' },
  { hanzi: '一起', pinyin: 'yīqǐ', spokenPinyin: 'yìqǐ', meaningVi: 'cùng nhau' },
  { hanzi: '一些', pinyin: 'yīxiē', spokenPinyin: 'yìxiē', meaningVi: 'một ít / một vài' },
  { hanzi: '然后', pinyin: 'ránhòu', meaningVi: 'sau đó' },
  { hanzi: '而且', pinyin: 'érqiě', meaningVi: 'hơn nữa / lại còn' },
  { hanzi: '当然', pinyin: 'dāngrán', meaningVi: 'đương nhiên / tất nhiên' },
  { hanzi: '欢迎', pinyin: 'huānyíng', meaningVi: 'hoan nghênh / chào đón' },
  { hanzi: '可爱', pinyin: 'kě’ài', meaningVi: 'dễ thương' },
  { hanzi: '今年', pinyin: 'jīnnián', meaningVi: 'năm nay' },
  { hanzi: '机场', pinyin: 'jīchǎng', meaningVi: 'sân bay' },
  { hanzi: '星期一', pinyin: 'xīngqīyī', meaningVi: 'thứ Hai' },
  { hanzi: '星期二', pinyin: 'xīngqī’èr', meaningVi: 'thứ Ba' },
  { hanzi: '星期三', pinyin: 'xīngqīsān', meaningVi: 'thứ Tư' },
  { hanzi: '星期四', pinyin: 'xīngqīsì', meaningVi: 'thứ Năm' },
  { hanzi: '星期五', pinyin: 'xīngqīwǔ', meaningVi: 'thứ Sáu' },
  { hanzi: '星期六', pinyin: 'xīngqīliù', meaningVi: 'thứ Bảy' },
  { hanzi: '十一', pinyin: 'shíyī', meaningVi: 'mười một (11)' },
  { hanzi: '十二', pinyin: 'shí’èr', meaningVi: 'mười hai (12)' },
  { hanzi: '十五', pinyin: 'shíwǔ', meaningVi: 'mười lăm (15)' },
  { hanzi: '二十', pinyin: 'èrshí', meaningVi: 'hai mươi (20)' },
  { hanzi: '九十', pinyin: 'jiǔshí', meaningVi: 'chín mươi (90)' },
  { hanzi: '越南', pinyin: 'Yuènán', meaningVi: 'Việt Nam' },
  { hanzi: '李明', pinyin: 'Lǐ Míng', meaningVi: 'Lý Minh (tên riêng)' },
  // Single-character verified words & particles appearing in the dialogues
  { hanzi: '张', pinyin: 'Zhāng', meaningVi: 'họ Trương' },
  { hanzi: '王', pinyin: 'Wáng', meaningVi: 'họ Vương' },
  { hanzi: '李', pinyin: 'Lǐ', meaningVi: 'họ Lý' },
  { hanzi: '国', pinyin: 'guó', meaningVi: 'nước / quốc gia' },
  { hanzi: '号', pinyin: 'hào', meaningVi: 'ngày (dương lịch) / số' },
  { hanzi: '两', pinyin: 'liǎng', meaningVi: 'hai (dùng trước lượng từ)' },
  { hanzi: '给', pinyin: 'gěi', meaningVi: 'cho / đưa cho' },
  { hanzi: '热', pinyin: 'rè', meaningVi: 'nóng' },
  { hanzi: '近', pinyin: 'jìn', meaningVi: 'gần' },
  { hanzi: '件', pinyin: 'jiàn', meaningVi: 'chiếc / bộ (lượng từ quần áo)' },
  { hanzi: '吧', pinyin: 'ba', meaningVi: 'nhé / đi (trợ từ ngữ khí)' },
  { hanzi: '啊', pinyin: 'a', meaningVi: 'à / ồ (thán từ / trợ từ)' },
  { hanzi: '只', pinyin: 'zhǐ', meaningVi: 'chỉ' },
  { hanzi: '没', pinyin: 'méi', meaningVi: 'không / chưa' },
  { hanzi: '也', pinyin: 'yě', meaningVi: 'cũng' },
  { hanzi: '见', pinyin: 'jiàn', meaningVi: 'gặp / thấy' },
  { hanzi: '分', pinyin: 'fēn', meaningVi: 'phút' },
  { hanzi: '杯', pinyin: 'bēi', meaningVi: 'cốc / ly (lượng từ)' },
  { hanzi: '菜', pinyin: 'cài', meaningVi: 'món ăn / rau' },
  { hanzi: '书', pinyin: 'shū', meaningVi: 'sách' },
  { hanzi: '吃', pinyin: 'chī', meaningVi: 'ăn' },
  { hanzi: '喝', pinyin: 'hē', meaningVi: 'uống' },
  { hanzi: '去', pinyin: 'qù', meaningVi: 'đi' },
  { hanzi: '来', pinyin: 'lái', meaningVi: 'đến' },
  { hanzi: '回', pinyin: 'huí', meaningVi: 'về / trở về' },
  { hanzi: '家', pinyin: 'jiā', meaningVi: 'nhà / gia đình' },
  { hanzi: '猫', pinyin: 'māo', meaningVi: 'mèo' },
  { hanzi: '狗', pinyin: 'gǒu', meaningVi: 'chó' },
  { hanzi: '小', pinyin: 'xiǎo', meaningVi: 'nhỏ / bé' },
  { hanzi: '大', pinyin: 'dà', meaningVi: 'to / lớn' },
  { hanzi: '看', pinyin: 'kàn', meaningVi: 'nhìn / xem / đọc' },
  // Verified Essential Chinese everyday lexical words & compounds (non-overlapping with HSK 1 dialogue tokenization)
  { hanzi: '早上', pinyin: 'zǎoshang', meaningVi: 'buổi sáng' },
  { hanzi: '早安', pinyin: "zǎo'ān", meaningVi: 'chào buổi sáng' },
  { hanzi: '晚安', pinyin: "wǎn'ān", meaningVi: 'chúc ngủ ngon' },
  { hanzi: '晚上', pinyin: 'wǎnshang', meaningVi: 'buổi tối' },
  { hanzi: '好久', pinyin: 'hǎojiǔ', spokenPinyin: 'háojiǔ', meaningVi: 'rất lâu rồi' },
  { hanzi: '回头', pinyin: 'huítóu', meaningVi: 'lát nữa / quay lại' },
  { hanzi: '慢走', pinyin: 'mànzǒu', meaningVi: 'đi cẩn thận nhé' },
  { hanzi: '光临', pinyin: 'guānglín', meaningVi: 'ghé thăm / quang lâm' },
  { hanzi: '一路顺风', pinyin: 'yīlù shùnfēng', spokenPinyin: 'yílù shùnfēng', meaningVi: 'thượng lộ bình an' },
  { hanzi: '最近', pinyin: 'zuìjìn', meaningVi: 'gần đây / dạo này' },
  { hanzi: '问题', pinyin: 'wèntí', meaningVi: 'vấn đề / câu hỏi' },
  { hanzi: '见面', pinyin: 'jiànmiàn', meaningVi: 'gặp mặt' },
  { hanzi: '不好意思', pinyin: 'bù hǎoyìsi', spokenPinyin: 'bù háoyìsi', meaningVi: 'ngại quá / xin lỗi' },
  { hanzi: '意思', pinyin: 'yìsi', meaningVi: 'ý nghĩa' },
  { hanzi: '知道', pinyin: 'zhīdao', meaningVi: 'biết' },
  { hanzi: '提醒', pinyin: 'tíxǐng', meaningVi: 'nhắc nhở' },
  { hanzi: '迟到', pinyin: 'chídào', meaningVi: 'đến muộn' },
  { hanzi: '明白', pinyin: 'míngbai', meaningVi: 'hiểu rõ' },
  { hanzi: '解释', pinyin: 'jiěshì', meaningVi: 'giải thích' },
  { hanzi: '原来', pinyin: 'yuánlái', meaningVi: 'hóa ra / vốn dĩ' },
  { hanzi: '这样', pinyin: 'zhèyàng', meaningVi: 'như vậy / thế này' },
  { hanzi: '一下', pinyin: 'yīxià', spokenPinyin: 'yíxià', meaningVi: 'một chút / một lát' },
  { hanzi: '一点', pinyin: 'yīdiǎn', spokenPinyin: 'yìdiǎn', meaningVi: 'một chút' },
  { hanzi: '一遍', pinyin: 'yībiàn', spokenPinyin: 'yíbiàn', meaningVi: 'một lần / một lượt' },
  { hanzi: '听清', pinyin: 'tīngqīng', meaningVi: 'nghe rõ' },
  { hanzi: '听懂', pinyin: 'tīngdǒng', meaningVi: 'nghe hiểu' },
  { hanzi: '听不懂', pinyin: 'tīng bù dǒng', meaningVi: 'nghe không hiểu' },
  { hanzi: '可以', pinyin: 'kěyǐ', spokenPinyin: 'kéyǐ', meaningVi: 'có thể / được' },
  { hanzi: '马上', pinyin: 'mǎshàng', meaningVi: 'lập tức / ngay bây giờ' },
  { hanzi: '帮助', pinyin: 'bāngzhù', meaningVi: 'giúp đỡ' },
  { hanzi: '帮忙', pinyin: 'bāngmáng', meaningVi: 'giúp một tay' },
  { hanzi: '随便', pinyin: 'suíbiàn', meaningVi: 'tự nhiên / tùy ý' },
  { hanzi: '不用', pinyin: 'bù yòng', spokenPinyin: 'bú yòng', meaningVi: 'không cần' },
  { hanzi: '应该', pinyin: 'yīnggāi', meaningVi: 'nên / đáng lẽ' },
  { hanzi: '小事', pinyin: 'xiǎoshì', meaningVi: 'chuyện nhỏ' },
  { hanzi: '一桩', pinyin: 'yīzhuāng', spokenPinyin: 'yìzhuāng', meaningVi: 'một vụ / một việc' },
  { hanzi: '辛苦', pinyin: 'xīnkǔ', meaningVi: 'vất vả' },
  { hanzi: '贵姓', pinyin: 'guìxìng', meaningVi: 'quý danh / họ (kính ngữ)' },
  { hanzi: '舒服', pinyin: 'shūfu', meaningVi: 'thoải mái / dễ chịu' },
  { hanzi: '有点', pinyin: 'yǒudiǎn', spokenPinyin: 'yóudiǎn', meaningVi: 'hơi / có chút' },
  { hanzi: '久等', pinyin: 'jiǔděng', spokenPinyin: 'jiúděng', meaningVi: 'đợi lâu' },
  { hanzi: '休息', pinyin: 'xiūxi', meaningVi: 'nghỉ ngơi' },
  { hanzi: '起床', pinyin: 'qǐchuáng', meaningVi: 'thức dậy' },
  { hanzi: '周末', pinyin: 'zhōumò', meaningVi: 'cuối tuần' },
  { hanzi: '上班', pinyin: 'shàngbān', meaningVi: 'đi làm' },
  { hanzi: '下班', pinyin: 'xiàbān', meaningVi: 'tan làm' },
  { hanzi: '上课', pinyin: 'shàngkè', meaningVi: 'vào lớp / đi học' },
  { hanzi: '下课', pinyin: 'xiàkè', meaningVi: 'tan học' },
  { hanzi: '洗澡', pinyin: 'xǐzǎo', spokenPinyin: 'xízǎo', meaningVi: 'tắm rửa' },
  { hanzi: '刷牙', pinyin: 'shuāyá', meaningVi: 'đánh răng' },
  { hanzi: '洗脸', pinyin: 'xǐliǎn', spokenPinyin: 'xíliǎn', meaningVi: 'rửa mặt' },
  { hanzi: '早饭', pinyin: 'zǎofàn', meaningVi: 'bữa sáng' },
  { hanzi: '午饭', pinyin: 'wǔfàn', meaningVi: 'bữa trưa' },
  { hanzi: '晚饭', pinyin: 'wǎnfàn', meaningVi: 'bữa tối' },
  { hanzi: '做饭', pinyin: 'zuòfàn', meaningVi: 'nấu cơm' },
  { hanzi: '一般', pinyin: 'yībān', spokenPinyin: 'yìbān', meaningVi: 'thông thường' },
  { hanzi: '有空', pinyin: 'yǒukòng', meaningVi: 'rảnh rỗi' },
  { hanzi: '早点', pinyin: 'zǎodiǎn', spokenPinyin: 'záodiǎn', meaningVi: 'sớm một chút' },
  { hanzi: '点菜', pinyin: 'diǎncài', meaningVi: 'gọi món' },
  { hanzi: '买单', pinyin: 'mǎidān', meaningVi: 'thanh toán / tính tiền' },
  { hanzi: '菜单', pinyin: 'càidān', meaningVi: 'thực đơn' },
  { hanzi: '图片', pinyin: 'túpiàn', meaningVi: 'hình ảnh' },
  { hanzi: '非常', pinyin: 'fēicháng', meaningVi: 'vô cùng / rất' },
  { hanzi: '好喝', pinyin: 'hǎohē', meaningVi: 'ngon (đồ uống)' },
  { hanzi: '奶茶', pinyin: 'nǎichá', meaningVi: 'trà sữa' },
  { hanzi: '服务员', pinyin: 'fúwùyuán', meaningVi: 'nhân viên phục vụ' },
  { hanzi: '热情', pinyin: 'rèqíng', meaningVi: 'nhiệt tình' },
  { hanzi: '打包', pinyin: 'dǎbāo', meaningVi: 'gói mang về' },
  { hanzi: '筷子', pinyin: 'kuàizi', meaningVi: 'đũa' },
  { hanzi: '咖啡', pinyin: 'kāfēi', meaningVi: 'cà phê' },
  { hanzi: '少糖', pinyin: 'shǎo táng', meaningVi: 'ít đường' },
  { hanzi: '已经', pinyin: 'yǐjīng', meaningVi: 'đã' },
  { hanzi: '便宜', pinyin: 'piányi', meaningVi: 'rẻ' },
  { hanzi: '老板', pinyin: 'lǎobǎn', spokenPinyin: 'láobǎn', meaningVi: 'ông chủ / bà chủ' },
  { hanzi: '一共', pinyin: 'yīgòng', spokenPinyin: 'yígòng', meaningVi: 'tổng cộng' },
  { hanzi: '刷卡', pinyin: 'shuākǎ', meaningVi: 'quẹt thẻ' },
  { hanzi: '支持', pinyin: 'zhīchí', meaningVi: 'hỗ trợ / ủng hộ' },
  { hanzi: '扫码', pinyin: 'sǎomǎ', spokenPinyin: 'sáomǎ', meaningVi: 'quét mã QR' },
  { hanzi: '付款', pinyin: 'fùkuǎn', meaningVi: 'thanh toán' },
  { hanzi: '现金', pinyin: 'xiànjīn', meaningVi: 'tiền mặt' },
  { hanzi: '试穿', pinyin: 'shìchuān', meaningVi: 'mặc thử' },
  { hanzi: '打折', pinyin: 'dǎzhé', meaningVi: 'giảm giá' },
  { hanzi: '小票', pinyin: 'xiǎopiào', meaningVi: 'hóa đơn / biên lai' },
  { hanzi: '需要', pinyin: 'xūyào', meaningVi: 'cần' },
  { hanzi: '袋子', pinyin: 'dàizi', meaningVi: 'cái túi' },
  { hanzi: '而已', pinyin: 'éryǐ', meaningVi: 'mà thôi / thôi' },
  { hanzi: '客气', pinyin: 'kèqi', meaningVi: 'khách sáo' },
  { hanzi: '这里', pinyin: 'zhèlǐ', meaningVi: 'ở đây' },
  { hanzi: '那里', pinyin: 'nàlǐ', meaningVi: 'ở kia' },
  { hanzi: '哪里', pinyin: 'nǎlǐ', spokenPinyin: 'nálǐ', meaningVi: 'ở đâu' },
  { hanzi: '地铁', pinyin: 'dìtiě', meaningVi: 'tàu điện ngầm' },
  { hanzi: '地铁站', pinyin: 'dìtiězhàn', meaningVi: 'ga tàu điện ngầm' },
  { hanzi: '左转', pinyin: 'zuǒzhuǎn', spokenPinyin: 'zuózhuǎn', meaningVi: 'rẽ trái' },
  { hanzi: '右转', pinyin: 'yòuzhuǎn', meaningVi: 'rẽ phải' },
  { hanzi: '路口', pinyin: 'lùkǒu', meaningVi: 'ngã tư / giao lộ' },
  { hanzi: '一直', pinyin: 'yīzhí', spokenPinyin: 'yìzhí', meaningVi: 'đi thẳng / luôn luôn' },
  { hanzi: '洗手间', pinyin: 'xǐshǒujiān', spokenPinyin: 'xíshǒujiān', meaningVi: 'nhà vệ sinh' },
  { hanzi: '附近', pinyin: 'fùjìn', meaningVi: 'gần đây / lân cận' },
  { hanzi: '公交车', pinyin: 'gōngjiāochē', meaningVi: 'xe buýt' },
  { hanzi: '迷路', pinyin: 'mílù', meaningVi: 'bị lạc đường' },
  { hanzi: '担心', pinyin: 'dānxīn', meaningVi: 'lo lắng' },
  { hanzi: '跟着', pinyin: 'gēnzhe', meaningVi: 'đi theo' },
  { hanzi: '下车', pinyin: 'xiàchē', meaningVi: 'xuống xe' },
  { hanzi: '上车', pinyin: 'shàngchē', meaningVi: 'lên xe' },
  { hanzi: '开车', pinyin: 'kāichē', meaningVi: 'lái xe' },
  { hanzi: '起飞', pinyin: 'qǐfēi', meaningVi: 'cất cánh' },
  { hanzi: '门口', pinyin: 'ménkǒu', meaningVi: 'cửa ra vào / cổng' },
  { hanzi: '加油', pinyin: 'jiāyóu', meaningVi: 'cố lên!' },
  { hanzi: '考试', pinyin: 'kǎoshì', meaningVi: 'thi cử / kỳ thi' },
  { hanzi: '注意', pinyin: 'zhùyì', meaningVi: 'chú ý' },
  { hanzi: '身体', pinyin: 'shēntǐ', meaningVi: 'sức khỏe / cơ thể' },
  { hanzi: '好运', pinyin: 'hǎoyùn', meaningVi: 'may mắn' },
  { hanzi: '祝福', pinyin: 'zhùfú', meaningVi: 'lời chúc phúc' },
  { hanzi: '开心', pinyin: 'kāixīn', meaningVi: 'vui vẻ' },
  { hanzi: '难过', pinyin: 'nánguò', meaningVi: 'buồn bã' },
  { hanzi: '下次', pinyin: 'xiàcì', meaningVi: 'lần sau' },
  { hanzi: '生气', pinyin: 'shēngqì', meaningVi: 'tức giận' },
  { hanzi: '为什么', pinyin: 'wèishénme', meaningVi: 'tại sao' },
  { hanzi: '这么', pinyin: 'zhème', meaningVi: 'như vậy / thế này' },
  { hanzi: '保重', pinyin: 'bǎozhòng', meaningVi: 'bảo trọng / giữ gìn sức khỏe' },
  { hanzi: '感冒', pinyin: 'gǎnmào', meaningVi: 'bị cảm cúm' },
  { hanzi: '一定', pinyin: 'yīdìng', spokenPinyin: 'yídìng', meaningVi: 'nhất định' },
  { hanzi: '恭喜', pinyin: 'gōngxǐ', meaningVi: 'chúc mừng' },
  { hanzi: '听说', pinyin: 'tīngshuō', meaningVi: 'nghe nói' },
  { hanzi: '找到', pinyin: 'zhǎodào', meaningVi: 'tìm thấy' },
  { hanzi: '通过', pinyin: 'tōngguò', meaningVi: 'vượt qua / đỗ' },
  { hanzi: '外面', pinyin: 'wàimiàn', meaningVi: 'bên ngoài' },
  { hanzi: '说话', pinyin: 'shuōhuà', meaningVi: 'nói chuyện' },
  { hanzi: '同学们', pinyin: 'tóngxuémen', meaningVi: 'các bạn học' },
  { hanzi: '大家', pinyin: 'dàjiā', meaningVi: 'mọi người' },
  { hanzi: '看看', pinyin: 'kànkan', meaningVi: 'xem thử' },
  { hanzi: '看一看', pinyin: 'kàn yī kàn', spokenPinyin: 'kàn yi kàn', meaningVi: 'xem một chút' },
  // Single-character verified words & particles appearing in vocabulary examples
  { hanzi: '早', pinyin: 'zǎo', meaningVi: 'sớm' },
  { hanzi: '晚', pinyin: 'wǎn', meaningVi: 'muộn / tối' },
  { hanzi: '您', pinyin: 'nín', meaningVi: 'ngài / ông / bà (kính ngữ)' },
  { hanzi: '找', pinyin: 'zhǎo', meaningVi: 'tìm' },
  { hanzi: '真', pinyin: 'zhēn', meaningVi: 'thật là' },
  { hanzi: '老', pinyin: 'lǎo', meaningVi: 'cũ / già / thân thiết' },
  { hanzi: '先', pinyin: 'xiān', meaningVi: 'trước' },
  { hanzi: '慢', pinyin: 'màn', meaningVi: 'chậm' },
  { hanzi: '快', pinyin: 'kuài', meaningVi: 'nhanh' },
  { hanzi: '走', pinyin: 'zǒu', meaningVi: 'đi bộ / đi' },
  { hanzi: '祝', pinyin: 'zhù', meaningVi: 'chúc' },
  { hanzi: '忙', pinyin: 'máng', meaningVi: 'bận' },
  { hanzi: '得', pinyin: 'de', meaningVi: 'được (trợ từ kết cấu)' },
  { hanzi: '还', pinyin: 'hái', meaningVi: 'vẫn / còn' },
  { hanzi: '帮', pinyin: 'bāng', meaningVi: 'giúp' },
  { hanzi: '哦', pinyin: 'ò', meaningVi: 'ồ / à' },
  { hanzi: '再', pinyin: 'zài', meaningVi: 'lại / thêm lần nữa' },
  { hanzi: '词', pinyin: 'cí', meaningVi: 'từ vựng' },
  { hanzi: '句', pinyin: 'jù', meaningVi: 'câu (lượng từ)' },
  { hanzi: '话', pinyin: 'huà', meaningVi: 'lời nói' },
  { hanzi: '懂', pinyin: 'dǒng', meaningVi: 'hiểu' },
  { hanzi: '让', pinyin: 'ràng', meaningVi: 'khiến / để' },
  { hanzi: '发', pinyin: 'fā', meaningVi: 'gửi / phát' },
  { hanzi: '拿', pinyin: 'ná', meaningVi: 'cầm / lấy' },
  { hanzi: '等', pinyin: 'děng', meaningVi: 'đợi / chờ' },
  { hanzi: '课', pinyin: 'kè', meaningVi: 'bài học / tiết học' },
  { hanzi: '跟', pinyin: 'gēn', meaningVi: 'cùng / theo' },
  { hanzi: '位', pinyin: 'wèi', meaningVi: 'vị (lượng từ lịch sự cho người)' },
  { hanzi: '半', pinyin: 'bàn', meaningVi: 'rưỡi / một nửa' },
  { hanzi: '要', pinyin: 'yào', meaningVi: 'muốn / cần / phải' },
  { hanzi: '别', pinyin: 'bié', meaningVi: 'đừng' },
  { hanzi: '忘', pinyin: 'wàng', meaningVi: 'quên' },
  { hanzi: '前', pinyin: 'qián', meaningVi: 'trước' },
  { hanzi: '后', pinyin: 'hòu', meaningVi: 'sau' },
  { hanzi: '双', pinyin: 'shuāng', meaningVi: 'đôi (lượng từ)' },
  { hanzi: '辣', pinyin: 'là', meaningVi: 'cay' },
  { hanzi: '碗', pinyin: 'wǎn', meaningVi: 'bát / chén' },
  { hanzi: '糖', pinyin: 'táng', meaningVi: 'đường' },
  { hanzi: '店', pinyin: 'diàn', meaningVi: 'cửa hàng / quán' },
  { hanzi: '饱', pinyin: 'bǎo', meaningVi: 'no' },
  { hanzi: '饿', pinyin: 'è', meaningVi: 'đói' },
  { hanzi: '贵', pinyin: 'guì', meaningVi: 'đắt' },
  { hanzi: '比', pinyin: 'bǐ', meaningVi: 'so với' },
  { hanzi: '鞋', pinyin: 'xié', meaningVi: 'giày' },
  { hanzi: '换', pinyin: 'huàn', meaningVi: 'đổi' },
  { hanzi: '就', pinyin: 'jiù', meaningVi: 'chính là / liền / chỉ' },
  { hanzi: '从', pinyin: 'cóng', meaningVi: 'từ' },
  { hanzi: '站', pinyin: 'zhàn', meaningVi: 'trạm / ga / đứng' },
  { hanzi: '接', pinyin: 'jiē', meaningVi: 'đón' },
  { hanzi: '到', pinyin: 'dào', meaningVi: 'đến' },
  { hanzi: '累', pinyin: 'lèi', meaningVi: 'mệt' },
  { hanzi: '新', pinyin: 'xīn', meaningVi: 'mới' },
  { hanzi: '问', pinyin: 'wèn', meaningVi: 'hỏi' },
  { hanzi: '谢', pinyin: 'xiè', meaningVi: 'cảm ơn' },
  { hanzi: '们', pinyin: 'men', meaningVi: 'các (hậu tố số nhiều)' },
  { hanzi: '路', pinyin: 'lù', meaningVi: 'con đường' },
  { hanzi: '门', pinyin: 'mén', meaningVi: 'cửa' },
  { hanzi: '心', pinyin: 'xīn', meaningVi: 'tim / lòng' },
  { hanzi: '用', pinyin: 'yòng', meaningVi: 'dùng' },
  { hanzi: '车', pinyin: 'chē', meaningVi: 'xe' },
  { hanzi: '饭', pinyin: 'fàn', meaningVi: 'cơm / bữa ăn' },
  { hanzi: '空', pinyin: 'kòng', meaningVi: 'rảnh / trống' },
  { hanzi: '左', pinyin: 'zuǒ', meaningVi: 'bên trái' },
  { hanzi: '右', pinyin: 'yòu', meaningVi: 'bên phải' },
  { hanzi: '起', pinyin: 'qǐ', meaningVi: 'dậy / lên' },
  { hanzi: '面', pinyin: 'miàn', meaningVi: 'mặt / phía' },
  { hanzi: '以后', pinyin: 'yǐhòu', meaningVi: 'sau khi / sau này' },
  { hanzi: '周六', pinyin: 'zhōuliù', meaningVi: 'thứ Bảy' },
  { hanzi: '一会儿', pinyin: 'yīhuìr', spokenPinyin: 'yíhuìr', meaningVi: 'một lát / chốc lát' },
  { hanzi: '桌上', pinyin: 'zhuōshàng', meaningVi: 'trên bàn' },
  { hanzi: '身上', pinyin: 'shēnshàng', meaningVi: 'trên người / mang theo người' },
  { hanzi: '中号', pinyin: 'zhōnghào', meaningVi: 'cỡ vừa (size M)' },
  { hanzi: '多久', pinyin: 'duōjiǔ', meaningVi: 'bao lâu' },
  { hanzi: '面试', pinyin: 'miànshì', meaningVi: 'phỏng vấn' },
  { hanzi: '学', pinyin: 'xué', meaningVi: 'học' },
  { hanzi: '洗', pinyin: 'xǐ', meaningVi: 'rửa / tắm' },
  { hanzi: '澡', pinyin: 'zǎo', meaningVi: 'tắm' },
  { hanzi: '付', pinyin: 'fù', meaningVi: 'trả tiền / thanh toán' },
  { hanzi: '打', pinyin: 'dǎ', meaningVi: 'đánh / gọi / giảm (giá)' },
  { hanzi: '折', pinyin: 'zhé', meaningVi: 'chiết khấu / giảm giá' },
  { hanzi: '睡', pinyin: 'shuì', meaningVi: 'ngủ' },
  { hanzi: '事', pinyin: 'shì', meaningVi: 'việc / chuyện' },
];

for (const entry of VERIFIED_DIALOGUE_WORDS) {
  if (!ALIGNMENT_LEXICON[entry.hanzi]) {
    ALIGNMENT_LEXICON[entry.hanzi] = entry;
  }
}

// Punctuation mapping from Chinese full-width marks to Pinyin-line punctuation
const PUNCTUATION_MAP: Record<string, string> = {
  '，': ',',
  '。': '.',
  '？': '?',
  '！': '!',
  '、': ',',
  '：': ':',
  '；': ';',
  '“': '“',
  '”': '”',
  '‘': '‘',
  '’': '’',
  ',': ',',
  '.': '.',
  '?': '?',
  '!': '!',
  ':': ':',
  ';': ';',
  '"': '"',
  "'": "'",
};

const SENTENCE_ENDING_PUNCT = new Set(['。', '？', '！', '.', '?', '!']);
const OPENING_PUNCT = new Set(['“', '‘', '(']);
const PROPER_NOUN_FIRST_UPPER = new Set([
  'Zhōngguó',
  'Běijīng',
  'Hànyǔ',
  'Yuènán',
  'Lǐ Míng',
  'Lǐ',
  'Wáng',
  'Zhāng',
]);

function capitalizePinyinFirstLetter(pinyin: string): string {
  if (!pinyin) return pinyin;
  const first = pinyin[0];
  return first.toUpperCase() + pinyin.slice(1);
}

/**
 * Extracts the lexical tone (1, 2, 3, 4, or 5 for neutral) of the first syllable of a Pinyin string.
 */
function getFirstSyllableTone(pinyin: string): 1 | 2 | 3 | 4 | 5 {
  const firstSegment = pinyin.trim().split(/[\s'’]+/)[0] || '';
  for (const ch of firstSegment) {
    if ('āēīōūǖĀĒĪŌŪǕ'.includes(ch)) return 1;
    if ('áéíóúǘÁÉÍÓÚǗ'.includes(ch)) return 2;
    if ('ǎěǐǒǔǚǍĚǏǑǓǙ'.includes(ch)) return 3;
    if ('àèìòùǜÀÈÌÒÙǛ'.includes(ch)) return 4;
  }
  return 5;
}

function isSingleThirdToneWord(hanzi: string, pinyin: string): boolean {
  if (hanzi.length !== 1) return false;
  return getFirstSyllableTone(pinyin) === 3;
}

function replaceThirdToneWithSecond(pinyin: string): string {
  return pinyin
    .replace('ǎ', 'á')
    .replace('ě', 'é')
    .replace('ǐ', 'í')
    .replace('ǒ', 'ó')
    .replace('ǔ', 'ú')
    .replace('ǚ', 'ǘ')
    .replace('Ǎ', 'Á')
    .replace('Ě', 'É')
    .replace('Ǐ', 'Í')
    .replace('Ǒ', 'Ó')
    .replace('Ǔ', 'Ú')
    .replace('Ǚ', 'Ǘ');
}

/**
 * Applies contextual Mandarin tone sandhi metadata to `spokenPinyin` WITHOUT
 * altering the dictionary `pinyin` or `displayPinyin` fields.
 */
function annotateContextualToneSandhi(tokens: AlignedSpeechToken[]): void {
  for (let i = 0; i < tokens.length; i += 1) {
    const cur = tokens[i];
    if (cur.type !== 'word') continue;

    // Look ahead to the immediate next token (must be adjacent word, not across punctuation)
    const next = tokens[i + 1];
    if (!next || next.type !== 'word') continue;

    const nextFirstTone = getFirstSyllableTone(next.pinyin);

    // 1. 不 (bù) before a 4th-tone syllable -> bú
    if (cur.hanzi === '不' && nextFirstTone === 4) {
      cur.spokenPinyin = 'bú';
      continue;
    }

    // 2. 一 (yī) before a 4th-tone syllable -> yí; before 1st/2nd/3rd -> yì
    if (cur.hanzi === '一') {
      if (nextFirstTone === 4) {
        cur.spokenPinyin = 'yí';
      } else if (nextFirstTone === 1 || nextFirstTone === 2 || nextFirstTone === 3) {
        cur.spokenPinyin = 'yì';
      }
      continue;
    }

    // 3. Common 3rd + 3rd tone sandhi in adjacent single-char words (e.g. 你+好, 很+好, 很+好吃, 很+好看, 我+很, 小+猫? no, 小+狗 -> xiáo gǒu)
    if (
      !cur.spokenPinyin &&
      isSingleThirdToneWord(cur.hanzi, cur.pinyin) &&
      nextFirstTone === 3 &&
      (cur.hanzi === '你' ||
        cur.hanzi === '很' ||
        cur.hanzi === '小' ||
        cur.hanzi === '我')
    ) {
      // Only annotate tight prosodic pairs (你好, 很好, 很好吃, 很好看, 小狗, 我很)
      if (
        (cur.hanzi === '你' && next.hanzi === '好') ||
        (cur.hanzi === '很' &&
          (next.hanzi === '好' ||
            next.hanzi === '好吃' ||
            next.hanzi === '好看')) ||
        (cur.hanzi === '小' && next.hanzi === '狗')
      ) {
        cur.spokenPinyin = replaceThirdToneWithSecond(cur.pinyin);
      }
    }
  }
}

/**
 * Aligns a Chinese sentence into word-level Hanzi <-> Pinyin tokens plus explicit
 * non-playable punctuation tokens.
 *
 * Guarantees:
 * - Every token gets a stable occurrence-unique ID (`${scopeId}-tok-${index}`).
 * - Reconstructing `tokens.map(t => t.hanzi).join('')` strictly equals `hanziText`.
 * - If any Chinese character cannot be mapped reliably, returns `{ tokens: [], aligned: false }`
 *   so the UI falls back safely to original rendering instead of displaying wrong alignments.
 */
export function alignChineseSentence(
  scopeId: string,
  hanziText: string
): AlignedSentenceResult {
  const source = hanziText.trim();
  if (!source) {
    return {
      tokens: [],
      aligned: false,
      unresolvedReason: 'Empty sentence text.',
    };
  }

  const tokens: AlignedSpeechToken[] = [];
  let i = 0;
  let tokenIdx = 0;
  let capitalizeNextWord = true;

  while (i < source.length) {
    const ch = source[i];

    // Preserve whitespace if present without breaking round-trip
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Explicit speaker label prefix (e.g. "A:", "B:") rendered as non-playable label token
    if ((ch === 'A' || ch === 'B') && source[i + 1] === ':') {
      const label = `${ch}:`;
      tokens.push({
        id: `${scopeId}-tok-${tokenIdx}`,
        hanzi: label,
        pinyin: label,
        displayPinyin: label,
        type: 'punctuation',
      });
      capitalizeNextWord = true;
      tokenIdx += 1;
      i += 2;
      continue;
    }

    // Explicit punctuation token (non-interactive, no audioText)
    if (Object.prototype.hasOwnProperty.call(PUNCTUATION_MAP, ch)) {
      const mappedPunct = PUNCTUATION_MAP[ch];
      tokens.push({
        id: `${scopeId}-tok-${tokenIdx}`,
        hanzi: ch,
        pinyin: mappedPunct,
        displayPinyin: mappedPunct,
        type: 'punctuation',
      });
      if (SENTENCE_ENDING_PUNCT.has(ch)) {
        capitalizeNextWord = true;
      }
      tokenIdx += 1;
      i += 1;
      continue;
    }

    // Word-level longest match (up to 4 characters for HSK 1 expressions like 什么时候)
    let matched: WordLexiconEntry | null = null;
    let matchLen = 0;
    const maxLen = Math.min(4, source.length - i);
    for (let len = maxLen; len >= 1; len -= 1) {
      const candidate = source.slice(i, i + len);
      if (ALIGNMENT_LEXICON[candidate]) {
        matched = ALIGNMENT_LEXICON[candidate];
        matchLen = len;
        break;
      }
    }

    if (!matched) {
      return {
        tokens: [],
        aligned: false,
        unresolvedReason: `Unmapped Hanzi character "${ch}" at index ${i} in "${source}".`,
      };
    }

    const dictionaryPinyin = matched.pinyin;
    const displayPinyin =
      capitalizeNextWord && !PROPER_NOUN_FIRST_UPPER.has(dictionaryPinyin)
        ? capitalizePinyinFirstLetter(dictionaryPinyin)
        : dictionaryPinyin;

    tokens.push({
      id: `${scopeId}-tok-${tokenIdx}`,
      hanzi: matched.hanzi,
      pinyin: dictionaryPinyin,
      displayPinyin,
      spokenPinyin: matched.spokenPinyin,
      meaningVi: matched.meaningVi,
      audioText: matched.hanzi,
      vocabId: matched.vocabId,
      type: 'word',
    });

    capitalizeNextWord = false;
    tokenIdx += 1;
    i += matchLen;
  }

  // Contextual tone sandhi metadata (never overwrites dictionary pinyin)
  annotateContextualToneSandhi(tokens);

  // Strict round-trip validation against original Hanzi string (ignoring internal spaces)
  const reconstructed = tokens.map((t) => t.hanzi).join('');
  const normalizedOriginal = source.replace(/\s+/g, '');
  if (reconstructed !== normalizedOriginal) {
    return {
      tokens: [],
      aligned: false,
      unresolvedReason: `Round-trip mismatch: "${reconstructed}" !== "${normalizedOriginal}".`,
    };
  }

  return {
    tokens,
    aligned: true,
  };
}

/**
 * Returns validated aligned tokens for a DialogueTurn (reusing explicit turn.alignedTokens if present).
 */
export function getAlignedDialogueTurn(
  turn: DialogueTurn
): AlignedSentenceResult {
  if (turn.alignedTokens && turn.alignedTokens.length > 0) {
    return { tokens: turn.alignedTokens, aligned: true };
  }
  return alignChineseSentence(`dlg-${turn.id}`, turn.hanzi);
}

/**
 * Returns validated aligned tokens for a RolePlayPrompt.
 */
export function getAlignedRolePlayPrompt(
  prompt: RolePlayPrompt
): AlignedSentenceResult {
  if (prompt.alignedTokens && prompt.alignedTokens.length > 0) {
    return { tokens: prompt.alignedTokens, aligned: true };
  }
  return alignChineseSentence(`rp-${prompt.id}`, prompt.suggestedHanzi);
}

/**
 * Returns validated aligned tokens for a VocabularyItem headword or phrase.
 * For single lexical headwords already matching the entry (1–3 chars without spaces/punctuation),
 * emits a clean single token preserving exact dictionary Pinyin & spokenPinyin; for multi-word
 * everyday phrases (e.g. 早上好, 好久不见, 请再说一遍), aligns word-by-word so learners can click
 * either Hanzi or Pinyin with bidirectional highlighting.
 */
export function getVocabHeadwordAlignment(
  vocab: VocabularyItem
): AlignedSentenceResult {
  if (vocab.alignedTokens && vocab.alignedTokens.length > 0) {
    return { tokens: vocab.alignedTokens, aligned: true };
  }
  const hasMultiplePinyinWords = /\s/.test(vocab.pinyin.trim());
  const hasPunctuation = /[，。？！、：；,.?!]/.test(vocab.hanzi);
  if (!hasMultiplePinyinWords && !hasPunctuation) {
    return {
      aligned: true,
      tokens: [
        {
          id: `voc-head-${vocab.id}-tok-0`,
          hanzi: vocab.hanzi,
          pinyin: vocab.pinyin,
          displayPinyin: vocab.pinyin,
          spokenPinyin: vocab.spokenPinyin,
          meaningVi: vocab.meaningVi,
          audioText: vocab.hanzi,
          vocabId: vocab.id,
          type: 'word',
        },
      ],
    };
  }
  const aligned = alignChineseSentence(`voc-head-${vocab.id}`, vocab.hanzi);
  if (aligned.aligned && aligned.tokens.length > 0) {
    return aligned;
  }
  // Safe whole-phrase single token fallback (always authentic Chinese audioText)
  return {
    aligned: true,
    tokens: [
      {
        id: `voc-head-${vocab.id}-tok-0`,
        hanzi: vocab.hanzi,
        pinyin: vocab.pinyin,
        displayPinyin: vocab.pinyin,
        spokenPinyin: vocab.spokenPinyin,
        meaningVi: vocab.meaningVi,
        audioText: vocab.hanzi,
        vocabId: vocab.id,
        type: 'word',
      },
    ],
  };
}

/**
 * Returns validated aligned tokens for a Vocabulary example sentence.
 */
export function getVocabExampleAlignment(
  vocabId: string,
  exampleIdx: number,
  example: VocabExample
): AlignedSentenceResult {
  if (example.alignedTokens && example.alignedTokens.length > 0) {
    return { tokens: example.alignedTokens, aligned: true };
  }
  return alignChineseSentence(`voc-ex-${vocabId}-${exampleIdx}`, example.hanzi);
}

/**
 * Converts a word-type AlignedSpeechToken into a PronunciationTarget compatible with AudioService.
 */
export function toPronunciationTarget(
  token: AlignedSpeechToken
): PronunciationTarget {
  return {
    id: token.id,
    displayText: token.displayPinyin || token.pinyin,
    pinyin: token.pinyin,
    spokenPinyin: token.spokenPinyin,
    hanzi: token.audioText || token.hanzi,
    meaningVi: token.meaningVi,
    audioType: token.hanzi.length === 1 ? 'syllable' : 'word',
  };
}

/**
 * Helper to determine whether a space should appear before a token in the Pinyin row.
 */
export function needsLeadingSpaceInPinyin(
  tokens: AlignedSpeechToken[],
  index: number
): boolean {
  if (index === 0) return false;
  const cur = tokens[index];
  const prev = tokens[index - 1];
  if (cur.type === 'punctuation') {
    return OPENING_PUNCT.has(cur.hanzi);
  }
  if (prev.type === 'punctuation' && OPENING_PUNCT.has(prev.hanzi)) {
    return false;
  }
  return true;
}
