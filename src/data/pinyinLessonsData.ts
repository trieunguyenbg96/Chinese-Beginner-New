import { Exercise, Lesson } from '../types/curriculum';

export const PINYIN_MASTERY_EXERCISES: Exercise[] = [
  // ==========================================
  // LESSON 1: Orientation, Zero Initial, y/w & Aspiration Principle (5 exercises)
  // ==========================================
  {
    id: 'ex-py1-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-1',
    type: 'pinyin_recognition',
    promptVi:
      'Một âm tiết Hanyu Pinyin hoàn chỉnh có thể bao gồm những thành phần cấu tạo nào?',
    options: [
      'Thanh mẫu (hoặc thanh mẫu rỗng) + Vận mẫu + Thanh điệu',
      'Chỉ gồm phụ âm đầu và dấu thanh điệu, không cần nguyên âm',
      'Luôn bắt buộc phải có phụ âm cuối -p, -t, -k như tiếng Việt',
      'Chỉ gồm chữ cái Latinh không có dấu thanh điệu',
    ],
    acceptedAnswers: [
      'Thanh mẫu (hoặc thanh mẫu rỗng) + Vận mẫu + Thanh điệu',
    ],
    explanationVi:
      'Mỗi âm tiết tiếng Trung gồm Thanh mẫu (phụ âm đầu, hoặc thanh mẫu rỗng Ø), Vận mẫu (phần vần nguyên âm/âm mũi) và Thanh điệu.',
  },
  {
    id: 'ex-py1-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-1',
    type: 'pinyin_recognition',
    promptVi:
      'Trong hệ thống Hanyu Pinyin, hai chữ cái "y" và "w" ở đầu âm tiết (như trong yī 一, wǒ 我, yuè 月) có bản chất là gì?',
    options: [
      'Quy ước chính tả đại diện cho âm tiết thanh mẫu rỗng bắt đầu bằng i, u, ü',
      'Hai phụ âm bật hơi mạnh giống hệt p và t',
      'Hai âm đọc giống hệt chữ "gi" và "v" của tiếng Việt',
      'Hai ký hiệu chỉ dùng cho từ mượn tiếng nước ngoài',
    ],
    acceptedAnswers: [
      'Quy ước chính tả đại diện cho âm tiết thanh mẫu rỗng bắt đầu bằng i, u, ü',
    ],
    explanationVi:
      'Tiếng Trung có 21 phụ âm đầu (thanh mẫu). Hai chữ "y" và "w" là quy ước chữ viết giúp phân tách rõ ranh giới âm tiết khi không có phụ âm đầu trước các vận mẫu dòng i, u, ü.',
  },
  {
    id: 'ex-py1-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-1',
    type: 'minimal_pair',
    promptVi:
      'Sự khác biệt ngữ âm cốt lõi giữa hai nhóm phụ âm (b, d, g, j, zh, z) và (p, t, k, q, ch, c) trong tiếng Trung là gì?',
    options: [
      'Cả hai nhóm đều là âm vô thanh; nhóm đầu KHÔNG bật hơi, nhóm sau BẬT HƠI mạnh',
      'Nhóm đầu là âm hữu thanh rung dây thanh quản giống chữ b, đ tiếng Việt',
      'Hai nhóm phát âm giống hệt nhau, chỉ khác cách viết chính tả',
      'Nhóm đầu chỉ đi với Thanh 1, nhóm sau chỉ đi với Thanh 4',
    ],
    acceptedAnswers: [
      'Cả hai nhóm đều là âm vô thanh; nhóm đầu KHÔNG bật hơi, nhóm sau BẬT HƠI mạnh',
    ],
    explanationVi:
      'Khác với tiếng Việt phân biệt hữu thanh/vô thanh ở b/p hay đ/t, tiếng Trung phân biệt bằng đối lập Vô thanh Không bật hơi vs Vô thanh Bật hơi.',
  },
  {
    id: 'ex-py1-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-1',
    type: 'pinyin_recognition',
    promptVi:
      'Khi nào chúng ta bắt buộc phải dùng dấu cách âm (\') giữa hai âm tiết Pinyin viết liền (ví dụ: nǚ\'ér 女儿, Xī\'ān 西安)?',
    options: [
      'Khi âm tiết đứng sau bắt đầu bằng nguyên âm a, o, hoặc e (thanh mẫu rỗng)',
      'Khi âm tiết đứng sau bắt đầu bằng bất kỳ phụ âm nào',
      'Khi cả hai âm tiết đều mang Thanh 3',
      'Giữa tất cả các từ ghép hai âm tiết trong tiếng Trung',
    ],
    acceptedAnswers: [
      'Khi âm tiết đứng sau bắt đầu bằng nguyên âm a, o, hoặc e (thanh mẫu rỗng)',
    ],
    explanationVi:
      'Dấu cách âm (\') chỉ đặt trước các âm tiết mở đầu bằng a, o, e khi ghép liền sau âm tiết khác để tránh nhập nhằng ranh giới âm tiết (Xī\'ān khác với xiān).',
  },
  {
    id: 'ex-py1-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-1',
    type: 'tone_identification',
    promptVi:
      'Nhận diện thanh điệu và quy ước chữ viết trong từ "衣服" (yīfu - quần áo):',
    hanziContext: '衣服',
    pinyinContext: 'yīfu',
    audioText: '衣服',
    options: [
      'Âm tiết đầu là thanh mẫu rỗng (i → yi) mang Thanh 1; âm tiết sau mang Thanh nhẹ (fu)',
      'Cả hai âm tiết đều mang Thanh 1 (yīfū)',
      'Âm tiết đầu mang Thanh 4, âm tiết sau mang Thanh 2',
      'Chữ y là phụ âm cuộn lưỡi',
    ],
    acceptedAnswers: [
      'Âm tiết đầu là thanh mẫu rỗng (i → yi) mang Thanh 1; âm tiết sau mang Thanh nhẹ (fu)',
    ],
    explanationVi:
      'Trong "衣服" (yīfu), chữ 衣 là vận mẫu đơn i đứng độc lập nên viết thành yī (Thanh 1), còn chữ 服 trong từ ghép này đọc thành Thanh nhẹ (fu).',
  },

  // ==========================================
  // LESSON 2: Labials b, p, m, f (5 exercises)
  // ==========================================
  {
    id: 'ex-py2-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-2',
    type: 'minimal_pair',
    promptVi:
      'Phân biệt cặp tối thiểu "爸" (bà - bố) và "怕" (pà - sợ): Người Việt cần chú ý gì khi phát âm hai chữ này?',
    hanziContext: '爸 (bà) vs 怕 (pà)',
    pinyinContext: 'bà vs pà',
    audioText: '爸爸',
    options: [
      '"bà" là âm hai môi vô thanh KHÔNG bật hơi; "pà" là âm hai môi BẬT HƠI mạnh (không đọc pà thành "phà")',
      'Đọc "bà" rung thanh quản như chữ "bà" tiếng Việt và đọc "pà" thành "phà"',
      'Cả hai chữ đều bật hơi mạnh như nhau',
      '"bà" dùng răng cắn môi dưới, còn "pà" mở miệng rộng',
    ],
    acceptedAnswers: [
      '"bà" là âm hai môi vô thanh KHÔNG bật hơi; "pà" là âm hai môi BẬT HƠI mạnh (không đọc pà thành "phà")',
    ],
    explanationVi:
      'Chữ "b" [p] trong Pinyin không rung dây thanh như "b" tiếng Việt, và chữ "p" [pʰ] là âm hai môi bật hơi chứ không phải âm môi-răng "ph" [f].',
  },
  {
    id: 'ex-py2-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-2',
    type: 'pinyin_recognition',
    promptVi:
      'Khi các thanh mẫu môi b, p, m, f ghép với vận mẫu đơn tròn môi "o" (bo, po, mo, fo), cách phát âm chuẩn là gì?',
    options: [
      'Có âm đệm tròn môi lướt nhẹ [uɔ] (nghe gần giống "puo, pʰuo, muo, fuo")',
      'Đọc phẳng hoàn toàn như chữ "bo, mo" trong tiếng Việt, không tròn môi',
      'Đọc thành nguyên âm "ư"',
      'Đọc thành vận mẫu mũi "-ong"',
    ],
    acceptedAnswers: [
      'Có âm đệm tròn môi lướt nhẹ [uɔ] (nghe gần giống "puo, pʰuo, muo, fuo")',
    ],
    explanationVi:
      'Sau b, p, m, f, chính tả Pinyin viết gọn là "o" (bo, po, mo, fo) nhưng khi phát âm, hai môi vẫn có độ chuyển tiếp tròn môi [uɔ].',
  },
  {
    id: 'ex-py2-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-2',
    type: 'pinyin_recognition',
    promptVi:
      'Theo quy tắc kết hợp âm tiết (phonotactics), nhóm thanh mẫu môi b, p, m, f KHÔNG BAO GIỜ kết hợp trực tiếp với vận mẫu nào sau đây?',
    options: [
      'Không kết hợp với nguyên âm tròn môi ü và không kết hợp với vận mẫu -ong',
      'Không kết hợp với nguyên âm a',
      'Không kết hợp với nguyên âm u',
      'Không kết hợp với vận mẫu -eng',
    ],
    acceptedAnswers: [
      'Không kết hợp với nguyên âm tròn môi ü và không kết hợp với vận mẫu -ong',
    ],
    explanationVi:
      'Nhóm âm môi b, p, m, f chỉ đi với "-eng" (như 朋友 péngyou, 风 fēng) chứ không bao giờ có âm tiết "bong, pong, mong, fong", và cũng không bao giờ ghép với "ü".',
  },
  {
    id: 'ex-py2-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-2',
    type: 'tone_identification',
    promptVi:
      'Trong từ "朋友" (péngyou - bạn bè), thanh mẫu và thanh điệu của âm tiết đầu tiên "朋" là gì?',
    hanziContext: '朋友',
    pinyinContext: 'péngyou',
    audioText: '朋友',
    options: [
      'Thanh mẫu môi bật hơi "p" + vận mẫu "eng" + Thanh 2 (péng)',
      'Thanh mẫu không bật hơi "b" + vận mẫu "ong" + Thanh 2 (bóng)',
      'Thanh mẫu môi-răng "f" + vận mẫu "eng" + Thanh 1',
      'Thanh mẫu "p" + Thanh 4 (pèng)',
    ],
    acceptedAnswers: [
      'Thanh mẫu môi bật hơi "p" + vận mẫu "eng" + Thanh 2 (péng)',
    ],
    explanationVi:
      'Chữ 朋 có Pinyin là péng (thanh mẫu p bật hơi, vận mẫu mũi sau eng, Thanh 2 đi lên 35), kết hợp với 友 đọc thanh nhẹ trong từ 朋友 (péngyou).',
  },
  {
    id: 'ex-py2-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-2',
    type: 'minimal_pair',
    promptVi:
      'Cặp từ nào dưới đây thể hiện đúng sự đối lập giữa thanh mẫu hai môi bật hơi "p" [pʰ] và thanh mẫu môi-răng "f" [f]?',
    options: [
      '朋友 (péngyou - hai môi bật hơi) và 饭店 (fàndiàn - răng trên chạm môi dưới)',
      '爸爸 (bàba) và 妈妈 (māma)',
      '买 (mǎi) và 卖 (mài)',
      '八 (bā) và 不 (bù)',
    ],
    acceptedAnswers: [
      '朋友 (péngyou - hai môi bật hơi) và 饭店 (fàndiàn - răng trên chạm môi dưới)',
    ],
    explanationVi:
      'Người Việt hay nhầm chữ "p" thành "ph". Trong tiếng Trung, "p" (péngyou) là âm hai môi bật hơi [pʰ], còn âm "ph" môi-răng [f] được viết bằng chữ "f" (fàndiàn).',
  },

  // ==========================================
  // LESSON 3: Alveolars d, t, n, l (5 exercises)
  // ==========================================
  {
    id: 'ex-py3-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-3',
    type: 'minimal_pair',
    promptVi:
      'Khi phát âm cặp từ "大" (dà - to lớn) và "太" (tài - quá, lắm), vị trí đầu lưỡi và luồng hơi khác nhau thế nào?',
    hanziContext: '大 (dà) vs 太 (tài)',
    pinyinContext: 'dà vs tài',
    audioText: '大',
    options: [
      'Đầu lưỡi cùng chạm lợi trên; "d" KHÔNG bật hơi (gần âm t tiếng Việt), còn "t" BẬT HƠI mạnh',
      '"d" đọc giống chữ "đ" hữu thanh tiếng Việt, còn "t" đọc giống chữ "t" không bật hơi',
      '"d" đặt lưỡi ở răng dưới, còn "t" cuộn lưỡi lên ngạc cứng',
      'Hai âm giống hệt nhau, chỉ khác vận mẫu a và ai',
    ],
    acceptedAnswers: [
      'Đầu lưỡi cùng chạm lợi trên; "d" KHÔNG bật hơi (gần âm t tiếng Việt), còn "t" BẬT HƠI mạnh',
    ],
    explanationVi:
      'Tuyệt đối không đọc chữ "d" trong Pinyin thành âm "đ" hay "d" của tiếng Việt. "d" là âm tắc đầu lưỡi vô thanh không bật hơi [t], còn "t" là âm bật hơi mạnh [tʰ].',
  },
  {
    id: 'ex-py3-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-3',
    type: 'minimal_pair',
    promptVi:
      'Để phân biệt rõ thanh mẫu mũi "n" (như trong 你 nǐ, 脑 nǎo) và thanh mẫu bên "l" (như trong 老师 lǎoshī, 冷 lěng), luồng hơi đi theo đường nào?',
    options: [
      'Với "n", luồng hơi thoát qua khoang mũi; với "l", luồng hơi thoát qua hai bên cạnh lưỡi',
      'Cả "n" và "l" đều chặn kín mũi và bật hơi mạnh ở môi',
      '"n" là âm cuộn lưỡi, còn "l" là âm mặt lưỡi',
      'Hai âm có thể thay thế tự do cho nhau trong tiếng Phổ thông chuẩn',
    ],
    acceptedAnswers: [
      'Với "n", luồng hơi thoát qua khoang mũi; với "l", luồng hơi thoát qua hai bên cạnh lưỡi',
    ],
    explanationVi:
      'Trong tiếng Phổ thông chuẩn, "n" [n] (âm mũi đầu lưỡi) và "l" [l] (âm bên đầu lưỡi) đối lập hoàn toàn về nghĩa (ví dụ: 脑 nǎo = não vs 老 lǎo = già/lão).',
  },
  {
    id: 'ex-py3-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-3',
    type: 'pinyin_recognition',
    promptVi:
      'Tại sao khi thanh mẫu "n" và "l" ghép với nguyên âm tròn môi "ü" (như trong 女 nǚ, 旅 lǚ), ta BẮT BUỘC phải giữ nguyên hai dấu chấm trên chữ ü?',
    hanziContext: '女儿',
    pinyinContext: 'nǚ\'ér',
    audioText: '女儿',
    options: [
      'Vì n và l kết hợp được với cả "u" (nu, lu) lẫn "ü" (nü, lü), nếu bỏ dấu chấm sẽ bị trùng chữ viết',
      'Vì mọi âm tiết trong tiếng Trung có nguyên âm ü đều không bao giờ được bỏ dấu chấm',
      'Vì n và l là hai âm cuống lưỡi',
      'Chỉ là thói quen ngẫu nhiên, có thể bỏ dấu chấm thành nu và lu cũng đúng',
    ],
    acceptedAnswers: [
      'Vì n và l kết hợp được với cả "u" (nu, lu) lẫn "ü" (nü, lü), nếu bỏ dấu chấm sẽ bị trùng chữ viết',
    ],
    explanationVi:
      'Khác với j, q, x (chỉ đi với ü mà không đi với u), hai phụ âm n và l đi được với cả u (như 路 lù - con đường) và ü (như 绿 lǜ - màu xanh lá), nên bắt buộc giữ dấu hai chấm trên ü.',
  },
  {
    id: 'ex-py3-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-3',
    type: 'tone_identification',
    promptVi:
      'Xác định Pinyin và Thanh điệu đúng của cặp động từ "听" (nghe) và "读" (đọc to):',
    hanziContext: '听 / 读',
    pinyinContext: 'tīng / dú',
    audioText: '听',
    options: [
      'tīng (Thanh 1, thanh mẫu t bật hơi) và dú (Thanh 2, thanh mẫu d không bật hơi)',
      'dīng (Thanh 1) và tú (Thanh 2)',
      'tǐng (Thanh 3) và dù (Thanh 4)',
      'thīng và đú',
    ],
    acceptedAnswers: [
      'tīng (Thanh 1, thanh mẫu t bật hơi) và dú (Thanh 2, thanh mẫu d không bật hơi)',
    ],
    explanationVi:
      '听 là tīng (t bật hơi + ing + Thanh 1 cao bằng); 读 là dú (d không bật hơi + u + Thanh 2 đi lên).',
  },
  {
    id: 'ex-py3-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-3',
    type: 'pinyin_recognition',
    promptVi:
      'Trong các cách viết dưới đây với nhóm thanh mẫu d, t, n, l, âm tiết nào là HỢP LỆ trong bảng âm tiết chuẩn Hanyu Pinyin?',
    options: [
      'duō (多 - nhiều), với âm đệm uo viết đầy đủ',
      'do (bỏ chữ u giống như bo, po, mo, fo)',
      'dǚ (thanh mẫu d ghép với nguyên âm tròn môi ü)',
      'tǚ (thanh mẫu t ghép với nguyên âm tròn môi ü)',
    ],
    acceptedAnswers: [
      'duō (多 - nhiều), với âm đệm uo viết đầy đủ',
    ],
    explanationVi:
      'Sau d, t, n, l, vận mẫu "uo" luôn viết đầy đủ là duo, tuo, nuo, luo (không viết do, to). Ngoài ra, d và t không bao giờ kết hợp với nguyên âm tròn môi ü.',
  },

  // ==========================================
  // LESSON 4: Velars g, k, h (5 exercises)
  // ==========================================
  {
    id: 'ex-py4-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-4',
    type: 'minimal_pair',
    promptVi:
      'Làm thế nào để phát âm đúng cặp phụ âm cuống lưỡi "g" (như trong 狗 gǒu, 个 gè) và "k" (như trong 看 kàn, 块 kuài)?',
    hanziContext: '个 (gè) vs 块 (kuài)',
    pinyinContext: 'gè vs kuài',
    audioText: '看',
    options: [
      'Cuống lưỡi nâng chạm ngạc mềm; "g" KHÔNG bật hơi (gần âm c/k tiếng Việt), còn "k" BẬT HƠI mạnh',
      '"g" đọc rung cổ họng như chữ "g/gh" tiếng Việt, còn "k" đọc không bật hơi',
      '"g" và "k" đều đặt đầu lưỡi ở răng cửa trên',
      '"k" đọc nhẹ như chữ "h", không cần bật hơi',
    ],
    acceptedAnswers: [
      'Cuống lưỡi nâng chạm ngạc mềm; "g" KHÔNG bật hơi (gần âm c/k tiếng Việt), còn "k" BẬT HƠI mạnh',
    ],
    explanationVi:
      'Trong Pinyin, "g" là âm tắc cuống lưỡi vô thanh không bật hơi [k], còn "k" là âm tắc cuống lưỡi vô thanh bật hơi mạnh [kʰ].',
  },
  {
    id: 'ex-py4-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-4',
    type: 'pinyin_recognition',
    promptVi:
      'Âm cuống lưỡi xát "h" (như trong 喝 hē - uống, 好 hǎo - tốt, 汉语 Hànyǔ) có đặc điểm phát âm nào?',
    hanziContext: '喝',
    pinyinContext: 'hē',
    audioText: '喝',
    options: [
      'Cuống lưỡi nâng gần ngạc mềm tạo độ ma sát hơi rõ hơn chữ "h" tiếng Việt (trung gian giữa h và kh nhẹ)',
      'Là âm câm hoàn toàn không phát ra tiếng',
      'Là âm hai môi bật hơi',
      'Phát âm bằng cách cuộn đầu lưỡi lên vòm miệng',
    ],
    acceptedAnswers: [
      'Cuống lưỡi nâng gần ngạc mềm tạo độ ma sát hơi rõ hơn chữ "h" tiếng Việt (trung gian giữa h và kh nhẹ)',
    ],
    explanationVi:
      'Thanh mẫu "h" [x] có vị trí cấu âm tại cuống lưỡi - ngạc mềm với độ xát hơi rõ ràng hơn âm thanh hầu [h] nhẹ của tiếng Việt.',
  },
  {
    id: 'ex-py4-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-4',
    type: 'pinyin_recognition',
    promptVi:
      'Theo quy tắc kết hợp âm tiết chuẩn, ba thanh mẫu cuống lưỡi g, k, h KHÔNG BAO GIỜ ghép trực tiếp với nhóm vận mẫu nào?',
    options: [
      'Không bao giờ ghép với các vận mẫu bắt đầu bằng i hoặc ü (không có gi, ki, hi, gü, kü, hü)',
      'Không bao giờ ghép với các vận mẫu bắt đầu bằng u (như guo, kuai, hui)',
      'Không bao giờ ghép với nguyên âm a và e',
      'Không bao giờ ghép với vận mẫu mũi -ang và -ong',
    ],
    acceptedAnswers: [
      'Không bao giờ ghép với các vận mẫu bắt đầu bằng i hoặc ü (không có gi, ki, hi, gü, kü, hü)',
    ],
    explanationVi:
      'Trong tiếng Phổ thông hiện đại, g, k, h chỉ kết hợp với vận mẫu dòng a, e, u (như ga, ge, gu, guo, kai, kan,喝 he, hui), tuyệt đối không đứng trước i hay ü.',
  },
  {
    id: 'ex-py4-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-4',
    type: 'tone_identification',
    promptVi:
      'Chọn Pinyin và thanh điệu chính xác cho hai từ HSK 1: "高兴" (vui vẻ) và "工作" (công việc/làm việc):',
    hanziContext: '高兴 / 工作',
    pinyinContext: 'gāoxìng / gōngzuò',
    audioText: '高兴',
    options: [
      'gāoxìng (Thanh 1 + Thanh 4) và gōngzuò (Thanh 1 + Thanh 4)',
      'kāoxìng (Thanh 1 + Thanh 4) và kōngzuò (Thanh 1 + Thanh 4)',
      'gǎoxíng (Thanh 3 + Thanh 2) và góngzuǒ (Thanh 2 + Thanh 3)',
      'gāoxīng (Thanh 1 + Thanh 1) và gòngzuò (Thanh 4 + Thanh 4)',
    ],
    acceptedAnswers: [
      'gāoxìng (Thanh 1 + Thanh 4) và gōngzuò (Thanh 1 + Thanh 4)',
    ],
    explanationVi:
      '高兴 đọc là gāoxìng (g không bật hơi, Thanh 1 + Thanh 4); 工作 đọc là gōngzuò (Thanh 1 + Thanh 4).',
  },
  {
    id: 'ex-py4-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-4',
    type: 'minimal_pair',
    promptVi:
      'So sánh hai âm tiết trong từ "看" (kàn - nhìn/đọc) và "汉" (Hàn - trong 汉语 Hànyǔ):',
    hanziContext: '看 (kàn) vs 汉语 (Hànyǔ)',
    pinyinContext: 'kàn vs Hànyǔ',
    audioText: '汉语',
    options: [
      'Cùng vận mẫu "-an" và Thanh 4, nhưng "kàn" là âm tắc cuống lưỡi bật hơi [kʰ], còn "Hàn" là âm xát cuống lưỡi [x]',
      'Hai chữ phát âm giống hệt nhau',
      '"kàn" kết thúc bằng âm mũi sau -ng, còn "Hàn" kết thúc bằng -n',
      '"kàn" là Thanh 2, còn "Hàn" là Thanh 4',
    ],
    acceptedAnswers: [
      'Cùng vận mẫu "-an" và Thanh 4, nhưng "kàn" là âm tắc cuống lưỡi bật hơi [kʰ], còn "Hàn" là âm xát cuống lưỡi [x]',
    ],
    explanationVi:
      'Với "kàn" (看), cuống lưỡi chạm hẳn vào ngạc mềm rồi bật hơi nổ ra; với "Hàn" (汉), cuống lưỡi chỉ nâng gần ngạc mềm để luồng hơi xát liên tục đi ra.',
  },

  // ==========================================
  // LESSON 5: Alveolo-palatals j, q, x (5 exercises)
  // ==========================================
  {
    id: 'ex-py5-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-5',
    type: 'pinyin_recognition',
    promptVi:
      'Khi phát âm ba thanh mẫu mặt lưỡi j, q, x (như trong 家 jiā, 七 qī, 谢谢 xièxie), đầu lưỡi của bạn phải đặt ở đâu?',
    hanziContext: '家 / 七 / 谢谢',
    pinyinContext: 'jiā / qī / xièxie',
    audioText: '家',
    options: [
      'Đầu lưỡi luôn hạ xuống chạm nhẹ mặt sau răng cửa hàm dưới, đồng thời nâng phần mặt lưỡi lên sát ngạc cứng',
      'Đầu lưỡi cuộn tròn ngược lên vòm họng trên',
      'Đầu lưỡi thè ra giữa hai hàm răng',
      'Hai môi mím chặt lại rồi bật ra',
    ],
    acceptedAnswers: [
      'Đầu lưỡi luôn hạ xuống chạm nhẹ mặt sau răng cửa hàm dưới, đồng thời nâng phần mặt lưỡi lên sát ngạc cứng',
    ],
    explanationVi:
      'Quy tắc cốt lõi của nhóm mặt lưỡi j, q, x là cố định đầu lưỡi ở mặt sau răng cửa dưới và dùng mặt lưỡi nâng lên tạo âm.',
  },
  {
    id: 'ex-py5-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-5',
    type: 'minimal_pair',
    promptVi:
      'Sự khác nhau giữa ba âm tiết "鸡/几" (jī/jǐ), "七" (qī) và "西/些" (xī/xiē) là gì?',
    hanziContext: '几 (jǐ) · 七 (qī) · 些 (xiē)',
    pinyinContext: 'jǐ · qī · xiē',
    audioText: '七',
    options: [
      'Cùng vị trí mặt lưỡi: "j" là âm tắc-xát KHÔNG bật hơi, "q" là âm tắc-xát BẬT HƠI mạnh, "x" là âm xát êm',
      '"j" đọc như chữ "d", "q" đọc như chữ "qu", "x" đọc như chữ "s" cong lưỡi',
      'Cả "j" và "q" đều không bật hơi',
      '"q" là âm cuống lưỡi, còn "j" và "x" là âm môi',
    ],
    acceptedAnswers: [
      'Cùng vị trí mặt lưỡi: "j" là âm tắc-xát KHÔNG bật hơi, "q" là âm tắc-xát BẬT HƠI mạnh, "x" là âm xát êm',
    ],
    explanationVi:
      'j [tɕ] và q [tɕʰ] có cùng vị trí đặt mặt lưỡi nhưng đối lập nhau ở luồng hơi bật mạnh của q; còn x [ɕ] để khe hẹp cho luồng hơi xát đi qua ngay từ đầu.',
  },
  {
    id: 'ex-py5-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-5',
    type: 'pinyin_recognition',
    promptVi:
      'Nhóm thanh mẫu mặt lưỡi j, q, x CHỈ có thể kết hợp với những dòng vận mẫu nào trong tiếng Trung?',
    options: [
      'Chỉ kết hợp với các vận mẫu bắt đầu bằng nguyên âm i hoặc nguyên âm tròn môi ü',
      'Chỉ kết hợp với a, o, e, u (như ja, qo, xu đọc âm u)',
      'Kết hợp được với tất cả 36 vận mẫu không giới hạn',
      'Chỉ kết hợp với vận mẫu cuốn lưỡi er',
    ],
    acceptedAnswers: [
      'Chỉ kết hợp với các vận mẫu bắt đầu bằng nguyên âm i hoặc nguyên âm tròn môi ü',
    ],
    explanationVi:
      'Do vị trí mặt lưỡi nâng cao sát ngạc cứng, j, q, x chỉ đi được với hai nguyên âm tiền cao là i [i] và ü [y]. Chính vì không bao giờ đi với u [u], nên khi j, q, x đi với ü, chữ viết lược bỏ dấu hai chấm thành ju, qu, xu.',
  },
  {
    id: 'ex-py5-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-5',
    type: 'pinyin_recognition',
    promptVi:
      'Khi nhìn thấy chữ viết Pinyin của từ "去" (qù - đi) và "学习" (xuéxí - học tập), bạn phải phát âm các nguyên âm đứng sau q và x như thế nào?',
    hanziContext: '去 / 学习',
    pinyinContext: 'qù / xuéxí',
    audioText: '学习',
    options: [
      'Phát âm bằng nguyên âm tròn môi "ü" [y] (qù = q + ü, xué = x + üe)',
      'Phát âm bằng nguyên âm "u" [u] giống như trong từ "bù" (不)',
      'Phát âm thành "qu" (cờ-u-qu) như trong tiếng Việt',
      'Bỏ qua nguyên âm, chỉ đọc phụ âm đầu',
    ],
    acceptedAnswers: [
      'Phát âm bằng nguyên âm tròn môi "ü" [y] (qù = q + ü, xué = x + üe)',
    ],
    explanationVi:
      'Theo quy tắc chính tả Pinyin, sau j, q, x, y thì chữ ü được bỏ hai dấu chấm trên đầu. Vì vậy "qù" và "xué" đều chứa nguyên âm tròn môi ü.',
  },
  {
    id: 'ex-py5-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-5',
    type: 'tone_identification',
    promptVi:
      'Chọn Pinyin có dấu thanh điệu đúng vị trí cho ba từ: "家" (nhà), "九" (số 9) và "钱" (tiền):',
    hanziContext: '家 / 九 / 钱',
    pinyinContext: 'jiā / jiǔ / qián',
    audioText: '九',
    options: [
      'jiā (Thanh 1 trên a) · jiǔ (Thanh 3 trên u) · qián (Thanh 2 trên a)',
      'jīa (dấu trên i) · jǐu (dấu trên i) · qían (dấu trên i)',
      'jià · jiù · qiàn',
      'zhā · zhǔ · chán',
    ],
    acceptedAnswers: [
      'jiā (Thanh 1 trên a) · jiǔ (Thanh 3 trên u) · qián (Thanh 2 trên a)',
    ],
    explanationVi:
      'Trong jiā và qián, nguyên âm chính là "a" nên dấu đặt trên "a". Trong "jiǔ" (viết tắt của jiou), quy tắc "-iu" quy định đặt dấu thanh trên chữ cái đứng sau là "u".',
  },

  // ==========================================
  // LESSON 6: Retroflexes zh, ch, sh, r & Dental sibilants z, c, s (5 exercises)
  // ==========================================
  {
    id: 'ex-py6-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-6',
    type: 'minimal_pair',
    promptVi:
      'Điểm khác biệt căn bản về vị trí lưỡi giữa nhóm âm cuộn lưỡi (zh, ch, sh, r) và nhóm âm đầu lưỡi trước (z, c, s) là gì?',
    hanziContext: '书 (shū) vs 三 (sān)',
    pinyinContext: 'shū vs sān',
    audioText: '书',
    options: [
      'Nhóm zh, ch, sh, r phải CONG đầu lưỡi lên hướng ngạc cứng; nhóm z, c, s giữ đầu lưỡi DUỖI THẲNG gần mặt sau răng cửa trên',
      'Nhóm zh, ch, sh, r giữ lưỡi thẳng, còn nhóm z, c, s cong lưỡi lên cao',
      'Cả hai nhóm đều đặt đầu lưỡi ở răng dưới như j, q, x',
      'Hai nhóm phát âm hoàn toàn giống nhau',
    ],
    acceptedAnswers: [
      'Nhóm zh, ch, sh, r phải CONG đầu lưỡi lên hướng ngạc cứng; nhóm z, c, s giữ đầu lưỡi DUỖI THẲNG gần mặt sau răng cửa trên',
    ],
    explanationVi:
      'Phân biệt cong lưỡi (retroflex: zh, ch, sh, r) và thẳng lưỡi sau răng cửa (dental sibilant: z, c, s) giúp bạn không bị lẫn lộn các cặp từ như 三 (sān - số 3) và 山 (shān - núi), 在 (zài - ở) và 债/寨 (zhài).',
  },
  {
    id: 'ex-py6-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-6',
    type: 'minimal_pair',
    promptVi:
      'Người Việt thường mắc lỗi gì khi nhìn thấy chữ cái "c" trong Pinyin (ví dụ: 菜 cài - món ăn/rau, 出租车 chūzūchē)?',
    hanziContext: '菜',
    pinyinContext: 'cài',
    audioText: '菜',
    options: [
      'Hay đọc nhầm thành âm cuống lưỡi "c/k" tiếng Việt; thực chất "c" trong Pinyin là âm đầu lưỡi thẳng BẬT HƠI [tsʰ]',
      'Đọc thành âm môi "b/p"',
      'Đọc thành âm mũi "m/n"',
      'Không có lỗi nào vì chữ c trong Pinyin đọc giống hệt chữ c tiếng Việt',
    ],
    acceptedAnswers: [
      'Hay đọc nhầm thành âm cuống lưỡi "c/k" tiếng Việt; thực chất "c" trong Pinyin là âm đầu lưỡi thẳng BẬT HƠI [tsʰ]',
    ],
    explanationVi:
      'Chữ "c" trong Pinyin tạo thành bộ ba đầu lưỡi thẳng với z và s: z [ts] (không bật hơi), c [tsʰ] (bật hơi mạnh qua kẽ răng cửa), s [s] (xát hơi). Tuyệt đối không đọc "cài" (菜) thành "cái" của tiếng Việt!',
  },
  {
    id: 'ex-py6-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-6',
    type: 'pinyin_recognition',
    promptVi:
      'Chữ cái "i" trong 7 âm tiết đặc biệt: zhi, chi, shi, ri và zi, ci, si (ví dụ: 吃 chī, 是 shì, 字 zì, 四 sì) được phát âm thế nào?',
    hanziContext: '吃 / 是 / 字 / 四',
    pinyinContext: 'chī / shì / zì / sì',
    audioText: '吃',
    options: [
      'Là nguyên âm đầu lưỡi ([ʅ] hoặc [ɿ]): giữ nguyên vị trí lưỡi của phụ âm đầu để ngân thành tiếng (nghe gần giống âm "ư"), KHÔNG đọc thành âm "i" [i]',
      'Đọc thành âm "i" [i] căng khóe miệng giống hệt như trong "bi, mi, ni"',
      'Đọc thành nguyên âm tròn môi "ü"',
      'Đọc thành nguyên âm đôi "ai"',
    ],
    acceptedAnswers: [
      'Là nguyên âm đầu lưỡi ([ʅ] hoặc [ɿ]): giữ nguyên vị trí lưỡi của phụ âm đầu để ngân thành tiếng (nghe gần giống âm "ư"), KHÔNG đọc thành âm "i" [i]',
    ],
    explanationVi:
      'Sau zh, ch, sh, r và z, c, s, chữ "i" là ký hiệu của nguyên âm đầu lưỡi: phát âm phụ âm đầu xong giữ nguyên vị trí lưỡi đó và rung dây thanh quản.',
  },
  {
    id: 'ex-py6-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-6',
    type: 'minimal_pair',
    promptVi:
      'Phân biệt cặp từ "十" (shí - số 10) và "四" (sì - số 4) khi đếm số trong tiếng Trung:',
    hanziContext: '十 (shí) vs 四 (sì)',
    pinyinContext: 'shí vs sì',
    audioText: '十',
    options: [
      '"十" (shí) cong đầu lưỡi + Thanh 2 đi lên; "四" (sì) duỗi thẳng đầu lưỡi sau răng cửa + Thanh 4 giáng mạnh',
      'Cả hai từ đều cong lưỡi và mang Thanh 2',
      'Cả hai từ đều thẳng lưỡi và mang Thanh 4',
      '"十" đọc là "xí" mặt lưỡi, còn "四" đọc là "tứ"',
    ],
    acceptedAnswers: [
      '"十" (shí) cong đầu lưỡi + Thanh 2 đi lên; "四" (sì) duỗi thẳng đầu lưỡi sau răng cửa + Thanh 4 giáng mạnh',
    ],
    explanationVi:
      'Cặp số 4 (四 sì) và 10 (十 shí) là bài luyện phát âm kinh điển: sì dùng âm đầu lưỡi thẳng s + Thanh 4, còn shí dùng âm cuộn lưỡi sh + Thanh 2.',
  },
  {
    id: 'ex-py6-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-6',
    type: 'pinyin_recognition',
    promptVi:
      'Khi phát âm thanh mẫu "r" trong các từ như "人" (rén - người), "热" (rè - nóng), "认识" (rènshi - quen biết), bạn cần lưu ý điều gì?',
    hanziContext: '人 / 热',
    pinyinContext: 'rén / rè',
    audioText: '人',
    options: [
      'Cong đầu lưỡi lên gần ngạc cứng giống vị trí của "sh" và làm rung dây thanh quản êm, KHÔNG đánh rung đầu lưỡi liên hồi',
      'Đánh rung đầu lưỡi thật mạnh vào lợi trên như tiếng Tây Ban Nha',
      'Đọc thành âm "d/gi" của tiếng Việt',
      'Bật hơi vô thanh thật mạnh',
    ],
    acceptedAnswers: [
      'Cong đầu lưỡi lên gần ngạc cứng giống vị trí của "sh" và làm rung dây thanh quản êm, KHÔNG đánh rung đầu lưỡi liên hồi',
    ],
    explanationVi:
      'Thanh mẫu "r" [ʐ / ɻ] là âm cuộn lưỡi hữu thanh tương ứng với vị trí của âm vô thanh "sh" [ʂ]: chỉ cần đặt lưỡi ở vị trí "sh" nhưng cho dây thanh quản rung êm.',
  },

  // ==========================================
  // LESSON 7: Simple Finals a, o, e, i, u, ü & Retroflex er (5 exercises)
  // ==========================================
  {
    id: 'ex-py7-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-7',
    type: 'pinyin_recognition',
    promptVi:
      'Hướng dẫn khẩu hình nào sau đây giúp người Việt phát âm chuẩn nguyên âm tròn môi "ü" [y] (như trong 女 nǚ, 去 qù, 月 yuè)?',
    hanziContext: '女 / 去',
    pinyinContext: 'nǚ / qù',
    audioText: '去',
    options: [
      'Phát âm nguyên âm "i" [i], giữ cố định vị trí lưỡi của âm "i" rồi từ từ chu tròn hai môi như đang huýt sáo',
      'Đọc trượt từ chữ "u" sang chữ "y" giống vần "uy" trong tiếng Việt',
      'Đọc giống hệt nguyên âm "u" [u] trong từ "bù"',
      'Mở miệng thật rộng như nguyên âm "a"',
    ],
    acceptedAnswers: [
      'Phát âm nguyên âm "i" [i], giữ cố định vị trí lưỡi của âm "i" rồi từ từ chu tròn hai môi như đang huýt sáo',
    ],
    explanationVi:
      'Nguyên âm "ü" [y] là nguyên âm đơn tiền cao tròn môi: khẩu hình môi và lưỡi giữ cố định từ đầu đến cuối, không trượt môi như vần "uy" tiếng Việt.',
  },
  {
    id: 'ex-py7-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-7',
    type: 'minimal_pair',
    promptVi:
      'Nguyên âm "e" trong từ "喝" (hē - uống), "热" (rè - nóng) khác với chữ "e" trong từ "谢谢" (xièxie - cảm ơn), "月" (yuè - tháng) như thế nào?',
    hanziContext: '喝 (hē) vs 谢谢 (xièxie)',
    pinyinContext: 'hē vs xièxie',
    audioText: '喝',
    options: [
      'Trong "hē, rè" là nguyên âm đơn [ɤ] (nghe chuyển từ ư sang ơ); còn khi đi sau i hoặc ü ("xiè, yuè") thì đọc là [ɛ] (gần với ê/e)',
      'Trong cả hai trường hợp đều đọc là "e" như tiếng Việt',
      'Trong cả hai trường hợp đều đọc là "ơ"',
      'Chữ "e" trong "hē" là âm tròn môi',
    ],
    acceptedAnswers: [
      'Trong "hē, rè" là nguyên âm đơn [ɤ] (nghe chuyển từ ư sang ơ); còn khi đi sau i hoặc ü ("xiè, yuè") thì đọc là [ɛ] (gần với ê/e)',
    ],
    explanationVi:
      'Chữ cái "e" trong Pinyin biểu thị âm [ɤ] (ưa/ơ) khi đứng một mình hoặc sau phụ âm, nhưng biểu thị âm [ɛ] (ê/e) trong vận mẫu ie và üe.',
  },
  {
    id: 'ex-py7-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-7',
    type: 'pinyin_recognition',
    promptVi:
      'Vận mẫu đặc biệt "er" (như trong 二 èr - số 2, 儿子 érzi - con trai) và âm hóa nhi "儿" (như trong 哪儿 nǎr, 一点儿 yìdiǎnr) có quy tắc gì?',
    hanziContext: '儿子 / 一点儿',
    pinyinContext: 'érzi / yìdiǎnr',
    audioText: '儿子',
    options: [
      'Vừa phát âm nguyên âm giữa [ə] vừa cuộn đầu lưỡi lên; "er" luôn tự làm âm tiết độc lập hoặc làm hậu tố -r, không bao giờ ghép sau thanh mẫu phụ âm',
      '"er" có thể ghép sau mọi phụ âm như ber, per, mer',
      'Khi thấy chữ 儿 ở cuối "一点儿", phải tách rời thành hai âm tiết đọc chậm "yì-diǎn-ér"',
      '"er" đọc giống hệt chữ "e" không cuộn lưỡi',
    ],
    acceptedAnswers: [
      'Vừa phát âm nguyên âm giữa [ə] vừa cuộn đầu lưỡi lên; "er" luôn tự làm âm tiết độc lập hoặc làm hậu tố -r, không bao giờ ghép sau thanh mẫu phụ âm',
    ],
    explanationVi:
      'Trong "一点儿" (yìdiǎnr) và "哪儿" (nǎr), chữ 儿 kết hợp ngay vào cuối vận mẫu đứng trước tạo thành một âm tiết cuộn lưỡi duy nhất (diǎnr, nǎr).',
  },
  {
    id: 'ex-py7-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-7',
    type: 'minimal_pair',
    promptVi:
      'So sánh ba âm tiết đều viết với chữ "i" là: "七" (qī - số 7), "吃" (chī - ăn) và "字" (zì - chữ):',
    hanziContext: '七 (qī) · 吃 (chī) · 字 (zì)',
    pinyinContext: 'qī · chī · zì',
    audioText: '字',
    options: [
      'Trong "qī" là nguyên âm [i] căng môi; trong "chī" là nguyên âm đầu lưỡi cuộn [ʅ]; trong "zì" là nguyên âm đầu lưỡi thẳng [ɿ]',
      'Ba chữ "i" này có âm đọc giống hệt nhau',
      'Trong "qī" đọc là "ư", còn trong "chī" và "zì" đọc là "i"',
      'Cả ba chữ đều đọc tròn môi',
    ],
    acceptedAnswers: [
      'Trong "qī" là nguyên âm [i] căng môi; trong "chī" là nguyên âm đầu lưỡi cuộn [ʅ]; trong "zì" là nguyên âm đầu lưỡi thẳng [ɿ]',
    ],
    explanationVi:
      'Hiểu rõ 3 giá trị ngữ âm của chữ cái "i" tùy theo nhóm thanh mẫu đứng trước (j/q/x vs zh/ch/sh/r vs z/c/s) giúp bạn phát âm chuẩn xác ngay từ đầu.',
  },
  {
    id: 'ex-py7-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-7',
    type: 'tone_identification',
    promptVi:
      'Chọn Pinyin đúng cho hai chữ số: "二" (số 2) và "五" (số 5):',
    hanziContext: '二 / 五',
    pinyinContext: 'èr / wǔ',
    audioText: '五',
    options: [
      'èr (vận mẫu cuốn lưỡi er, Thanh 4) và wǔ (vận mẫu đơn u viết với quy ước w, Thanh 3)',
      'ēr (Thanh 1) và ú (Thanh 2)',
      'èr (Thanh 4) và vǔ (đọc âm v răng-môi tiếng Việt)',
      'àr và wù',
    ],
    acceptedAnswers: [
      'èr (vận mẫu cuốn lưỡi er, Thanh 4) và wǔ (vận mẫu đơn u viết với quy ước w, Thanh 3)',
    ],
    explanationVi:
      'Số 2 là 二 (èr - Thanh 4 giáng mạnh, cuộn lưỡi); số 5 là 五 (wǔ - nguyên âm đơn u mang Thanh 3, viết thêm w ở đầu).',
  },

  // ==========================================
  // LESSON 8: Compound Finals, Nasal Finals (-n vs -ng) & Contractions (5 exercises)
  // ==========================================
  {
    id: 'ex-py8-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-8',
    type: 'pinyin_recognition',
    promptVi:
      'Ba vận mẫu viết rút gọn "-iu" (như trong 六 liù, 九 jiǔ), "-ui" (như trong 水 shuǐ, 会 huì) và "-un" (như trong 困 kùn) có dạng nguyên mẫu đầy đủ là gì?',
    hanziContext: '六 / 九 / 水 / 会',
    pinyinContext: 'liù / jiǔ / shuǐ / huì',
    audioText: '水',
    options: [
      'Dạng đầy đủ là iou, uei, uen (khi phát âm vẫn lướt qua nguyên âm giữa o/e)',
      'Dạng đầy đủ là iau, uai, uan',
      'Không có nguyên âm nào bị lược bỏ ở giữa',
      'Dạng đầy đủ là üu, üi, ün',
    ],
    acceptedAnswers: [
      'Dạng đầy đủ là iou, uei, uen (khi phát âm vẫn lướt qua nguyên âm giữa o/e)',
    ],
    explanationVi:
      'Chính tả Pinyin quy định rút gọn iou → -iu, uei → -ui, uen → -un khi đứng sau phụ âm đầu, nhưng khi đọc vẫn giữ nguyên âm lướt ở giữa.',
  },
  {
    id: 'ex-py8-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-8',
    type: 'minimal_pair',
    promptVi:
      'Lỗi phổ biến của người Việt khi phát âm các vận mẫu mũi sau kết thúc bằng "-ng" (như trong 中国 Zhōngguó, 上 shàng, 冷 lěng) là gì?',
    hanziContext: '中国 / 上 / 冷',
    pinyinContext: 'Zhōngguó / shàng / lěng',
    audioText: '中国',
    options: [
      'Hay khép chặt hai môi ở cuối âm "-ong/-ang" giống tiếng Việt; phát âm chuẩn tiếng Trung phải giữ MIỆNG MỞ và chỉ nâng cuống lưỡi chạm ngạc mềm',
      'Mở miệng quá rộng ở cuối âm "-n"',
      'Cuộn đầu lưỡi ở tất cả các âm mũi',
      'Bỏ qua hoàn toàn âm mũi',
    ],
    acceptedAnswers: [
      'Hay khép chặt hai môi ở cuối âm "-ong/-ang" giống tiếng Việt; phát âm chuẩn tiếng Trung phải giữ MIỆNG MỞ và chỉ nâng cuống lưỡi chạm ngạc mềm',
    ],
    explanationVi:
      'Trong tiếng Trung, kết thúc "-ng" [ŋ] hoàn toàn thực hiện bằng cuống lưỡi chạm ngạc mềm, hai môi tuyệt đối không khép lại như khi người Việt đọc chữ "ông, không".',
  },
  {
    id: 'ex-py8-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-8',
    type: 'minimal_pair',
    promptVi:
      'Trong các vận mẫu "ian" (như 今天 jīntiān, 钱 qián, 年 nián) và "üan" (như 远 yuǎn), nguyên âm "a" ở giữa được phát âm nghiêng về âm nào?',
    hanziContext: '今天 / 钱',
    pinyinContext: 'jīntiān / qián',
    audioText: '今天',
    options: [
      'Nghiêng về âm [ɛ] (nghe gần giống "i-en" / "uy-en"), không mở rộng hàm như "a" trong "an/ang"',
      'Đọc thành âm "o" tròn môi',
      'Đọc thành âm "ư"',
      'Bỏ qua không đọc âm ở giữa',
    ],
    acceptedAnswers: [
      'Nghiêng về âm [ɛ] (nghe gần giống "i-en" / "uy-en"), không mở rộng hàm như "a" trong "an/ang"',
    ],
    explanationVi:
      'Do chịu ảnh hưởng của âm đệm cao i/ü ở trước và âm đầu lưỡi -n ở sau, nguyên âm "a" trong ian và üan nâng cao thành [ɛ] (jīntiān nghe gần "chin-thiên").',
  },
  {
    id: 'ex-py8-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-8',
    type: 'pinyin_recognition',
    promptVi:
      'Theo quy tắc đặt dấu thanh điệu của Pinyin, tại sao từ "九" (số 9) đặt dấu trên chữ u (jiǔ) còn từ "水" (nước) lại đặt dấu trên chữ i (shuǐ)?',
    hanziContext: '九 (jiǔ) · 水 (shuǐ)',
    pinyinContext: 'jiǔ · shuǐ',
    audioText: '九',
    options: [
      'Vì đối với tổ hợp rút gọn "-iu" và "-ui", dấu thanh điệu luôn đặt trên chữ cái nguyên âm đứng SAU',
      'Vì chữ u luôn luôn được ưu tiên hơn chữ i trong mọi trường hợp',
      'Vì chữ i luôn luôn được ưu tiên hơn chữ u',
      'Đặt ở chữ nào cũng được',
    ],
    acceptedAnswers: [
      'Vì đối với tổ hợp rút gọn "-iu" và "-ui", dấu thanh điệu luôn đặt trên chữ cái nguyên âm đứng SAU',
    ],
    explanationVi:
      'Trong jiǔ (gốc là jiou) và shuǐ (gốc là shuei), nguyên âm chính ở giữa (o/e) đã bị lược bỏ khi viết, nên dấu thanh chuyển về nguyên âm đứng sau.',
  },
  {
    id: 'ex-py8-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-8',
    type: 'tone_identification',
    promptVi:
      'Chọn Pinyin chính xác cho cặp từ chỉ vị trí: "上" (trên) và "本" (quyển/cuốn):',
    hanziContext: '上 / 本',
    pinyinContext: 'shàng / běn',
    audioText: '上',
    options: [
      'shàng (âm mũi sau -ang, Thanh 4) và běn (âm mũi trước -en, Thanh 3)',
      'shàn (âm mũi trước -an) và běng (âm mũi sau -eng)',
      'sàng (thẳng lưỡi) và pěn (bật hơi)',
      'shāng (Thanh 1) và bèn (Thanh 4)',
    ],
    acceptedAnswers: [
      'shàng (âm mũi sau -ang, Thanh 4) và běn (âm mũi trước -en, Thanh 3)',
    ],
    explanationVi:
      '上 là shàng (sh cuộn lưỡi + ang mũi sau + Thanh 4); 本 là běn (b không bật hơi + en mũi trước + Thanh 3).',
  },

  // ==========================================
  // LESSON 9: Four Tones, Half-Third Tone & Neutral Tone (5 exercises)
  // ==========================================
  {
    id: 'ex-py9-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-9',
    type: 'tone_identification',
    promptVi:
      'Khái niệm "Bán thanh ba" (Half-third tone, cao độ 21) trong tiếng Trung thực tế được áp dụng khi nào?',
    hanziContext: '老师 / 喜欢 / 好看',
    pinyinContext: 'lǎoshī / xǐhuan / hǎokàn',
    audioText: '老师',
    options: [
      'Khi một âm tiết Thanh 3 đứng trước Thanh 1, Thanh 2, Thanh 4 hoặc đa số Thanh nhẹ: chỉ đọc phần hạ trầm xuống (21) mà không ngân ngoắc lên (214)',
      'Khi hai âm tiết Thanh 3 đứng liền nhau (như 你好)',
      'Khi âm tiết Thanh 3 đứng một mình độc lập',
      'Đổi tất cả các âm tiết Thanh 3 thành Thanh 1',
    ],
    acceptedAnswers: [
      'Khi một âm tiết Thanh 3 đứng trước Thanh 1, Thanh 2, Thanh 4 hoặc đa số Thanh nhẹ: chỉ đọc phần hạ trầm xuống (21) mà không ngân ngoắc lên (214)',
    ],
    explanationVi:
      'Trong giao tiếp tự nhiên, khi Thanh 3 đứng trước T1 (老师 lǎoshī), T2 (美国 Měiguó), T4 (好看 hǎokàn) hoặc Thanh nhẹ (喜欢 xǐhuan), nó chỉ đọc nửa đầu hạ trầm (21).',
  },
  {
    id: 'ex-py9-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-9',
    type: 'tone_identification',
    promptVi:
      'Đặc điểm cao độ của "Thanh nhẹ" (Khinh thanh, như âm tiết thứ hai trong 妈妈 māma, 朋友 péngyou, 喜欢 xǐhuan, 爸爸 bàba) là gì?',
    hanziContext: '妈妈 / 喜欢 / 爸爸',
    pinyinContext: 'māma / xǐhuan / bàba',
    audioText: '妈妈',
    options: [
      'Đọc ngắn và nhẹ; cao độ không cố định mà phụ thuộc vào thanh điệu của âm tiết ngay trước nó (hạ thấp sau T1/T2/T4, nâng nhẹ lên sau T3)',
      'Luôn luôn đọc cao ngang bằng như Thanh 1',
      'Luôn luôn đọc giáng mạnh như Thanh 4',
      'Là âm câm không phát ra tiếng',
    ],
    acceptedAnswers: [
      'Đọc ngắn và nhẹ; cao độ không cố định mà phụ thuộc vào thanh điệu của âm tiết ngay trước nó (hạ thấp sau T1/T2/T4, nâng nhẹ lên sau T3)',
    ],
    explanationVi:
      'Thanh nhẹ đọc ngắn, thả lỏng và lấy cao độ theo điểm kết thúc của thanh đứng trước: sau T1, T2, T4 thì rơi thấp; sau T3 (vốn đã trầm ở 21) thì nâng nhẹ lên.',
  },
  {
    id: 'ex-py9-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-9',
    type: 'minimal_pair',
    promptVi:
      'Hai từ "买" (mǎi - mua) và "卖" (mài - bán) trong HSK 1 chỉ khác nhau ở điểm nào?',
    hanziContext: '买 (mǎi) vs 卖 (mài)',
    pinyinContext: 'mǎi vs mài',
    audioText: '买',
    options: [
      'Khác nhau hoàn toàn ở Thanh điệu: "买" (mua) mang Thanh 3 (mǎi - trầm xuống), còn "卖" (bán) mang Thanh 4 (mài - giáng mạnh từ cao xuống thấp)',
      'Khác nhau ở thanh mẫu m và n',
      'Khác nhau ở vận mẫu ai và ei',
      'Hai từ phát âm giống hệt nhau, chỉ khác chữ Hán',
    ],
    acceptedAnswers: [
      'Khác nhau hoàn toàn ở Thanh điệu: "买" (mua) mang Thanh 3 (mǎi - trầm xuống), còn "卖" (bán) mang Thanh 4 (mài - giáng mạnh từ cao xuống thấp)',
    ],
    explanationVi:
      'Trong tiếng Trung, thanh điệu phân biệt nghĩa của từ: 买 (mǎi - Thanh 3) là mua vào, còn 卖 (mài - Thanh 4) là bán ra.',
  },
  {
    id: 'ex-py9-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-9',
    type: 'tone_identification',
    promptVi:
      'Trợ từ nghi vấn "吗" (ma), trợ từ "呢" (ne), trợ từ sở hữu "的" (de) và trợ từ ngữ khí "了" (le) thường mang thanh điệu nào trong câu?',
    hanziContext: '吗 / 呢 / 的 / 了',
    pinyinContext: 'ma / ne / de / le',
    audioText: '你好',
    options: [
      'Mang Thanh nhẹ (không đánh dấu thanh điệu trên chữ cái và đọc ngắn, nhẹ)',
      'Luôn mang Thanh 4 giáng mạnh',
      'Luôn mang Thanh 3 đầy đủ (214)',
      'Luôn mang Thanh 1 kéo dài',
    ],
    acceptedAnswers: [
      'Mang Thanh nhẹ (không đánh dấu thanh điệu trên chữ cái và đọc ngắn, nhẹ)',
    ],
    explanationVi:
      'Các hư từ ngữ pháp phổ biến nhất trong HSK 1 như 的 (de), 了 (le), 吗 (ma), 呢 (ne) và hậu tố 们 (men), 子 (zi) đều mang Thanh nhẹ.',
  },
  {
    id: 'ex-py9-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-9',
    type: 'tone_identification',
    promptVi:
      'Mô tả đường nét cao độ 5 bậc (Chao tone numerals) nào dưới đây là ĐÚNG cho 4 thanh điệu chuẩn tiếng Phổ thông?',
    options: [
      'Thanh 1: 55 (cao bằng) · Thanh 2: 35 (đi lên) · Thanh 3: 214/21 (trầm) · Thanh 4: 51 (giáng mạnh)',
      'Thanh 1: 11 · Thanh 2: 51 · Thanh 3: 55 · Thanh 4: 35',
      'Tất cả 4 thanh đều bắt đầu từ bậc 3',
      'Thanh 4 bắt đầu từ bậc thấp nhất (1) đi lên bậc 5',
    ],
    acceptedAnswers: [
      'Thanh 1: 55 (cao bằng) · Thanh 2: 35 (đi lên) · Thanh 3: 214/21 (trầm) · Thanh 4: 51 (giáng mạnh)',
    ],
    explanationVi:
      'Hệ thống 5 bậc cao độ của Yuen Ren Chao xác định: T1 = 55, T2 = 35, T3 = 214 (hoặc bán thanh ba 21), T4 = 51.',
  },

  // ==========================================
  // LESSON 10: Tone Sandhi (3+3, 不, 一) & Pinyin Mastery Assessment (6 exercises)
  // ==========================================
  {
    id: 'ex-py10-01',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-10',
    type: 'tone_sandhi',
    promptVi:
      'Phân biệt Pinyin từ điển (Lexical Pinyin) và phát âm ngữ cảnh (Contextual Pronunciation) của các từ "你好" và "水果":',
    hanziContext: '你好 / 水果',
    pinyinContext: 'nǐ hǎo / shuǐguǒ',
    audioText: '你好',
    options: [
      'Chữ viết Pinyin từ điển giữ nguyên "nǐ hǎo, shuǐguǒ", nhưng khi nói trong ngữ cảnh âm tiết đầu biến thành Thanh 2: "ní hǎo, shuíguǒ"',
      'Khi viết Pinyin chuẩn bắt buộc phải sửa dấu thành "ní hǎo, shuíguǒ"',
      'Không có hiện tượng biến điệu, giữ nguyên hai Thanh 3 đầy đủ 214 + 214',
      'Âm tiết thứ hai biến thành Thanh 4',
    ],
    acceptedAnswers: [
      'Chữ viết Pinyin từ điển giữ nguyên "nǐ hǎo, shuǐguǒ", nhưng khi nói trong ngữ cảnh âm tiết đầu biến thành Thanh 2: "ní hǎo, shuíguǒ"',
    ],
    explanationVi:
      'Quy tắc biến điệu 3 + 3 → 2 + 3 chỉ thay đổi cách phát âm thực tế (contextual pronunciation), còn chữ viết Pinyin chuẩn (lexical Pinyin) vẫn giữ nguyên dấu Thanh 3 gốc.',
  },
  {
    id: 'ex-py10-02',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-10',
    type: 'tone_sandhi',
    promptVi:
      'Trong các cụm từ có chữ "不" dưới đây, nhóm nào có chữ 不 biến điệu thành Thanh 2 (bú), và nhóm nào giữ nguyên Thanh 4 (bù)?',
    hanziContext: '不是, 不去, 不客气 vs 不吃, 不来, 不好',
    pinyinContext: 'bù shì, bù qù, bù kèqi vs bù chī, bù lái, bù hǎo',
    audioText: '不客气',
    options: [
      'Trước Thanh 4 (不是 bú shì, 不去 bú qù, 不客气 bú kèqi) đổi thành "bú"; trước Thanh 1, 2, 3 (不吃 bù chī, 不来 bù lái, 不好 bù hǎo) giữ nguyên "bù"',
      'Tất cả mọi cụm từ có chữ 不 đều đọc là "bú"',
      'Trước Thanh 1, 2, 3 đọc là "bú", còn trước Thanh 4 đọc là "bù"',
      'Tất cả đều đọc là Thanh nhẹ "bu"',
    ],
    acceptedAnswers: [
      'Trước Thanh 4 (不是 bú shì, 不去 bú qù, 不客气 bú kèqi) đổi thành "bú"; trước Thanh 1, 2, 3 (不吃 bù chī, 不来 bù lái, 不好 bù hǎo) giữ nguyên "bù"',
    ],
    explanationVi:
      'Chữ 不 (bù) chỉ biến điệu sang Thanh 2 (bú) khi đứng ngay trước một âm tiết mang Thanh 4.',
  },
  {
    id: 'ex-py10-03',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-10',
    type: 'tone_sandhi',
    promptVi:
      'Quy tắc biến điệu của chữ "一" (yī) và NGOẠI LỆ giữ nguyên Thanh 1 được áp dụng thế nào trong các từ: "一月" (tháng 1), "一天" (1 ngày), "一本" (1 quyển), "一个" (1 cái)?',
    hanziContext: '一月 · 一天 · 一本 · 一个',
    pinyinContext: 'Yīyuè · yì tiān · yì běn · yí gè',
    audioText: '一个',
    options: [
      '一月 giữ nguyên Thanh 1 (Yīyuè - vì chỉ thứ tự tháng Một); 一天 (yì tiān) và 一本 (yì běn) đổi sang Thanh 4; 一个 (yí gè) đổi sang Thanh 2 trước Thanh 4',
      'Tất cả đều đọc là yī không biến điệu',
      '一月 đọc là Yíyuè, còn 一个 đọc là yì gè',
      'Tất cả đều đổi sang Thanh 2 (yí)',
    ],
    acceptedAnswers: [
      '一月 giữ nguyên Thanh 1 (Yīyuè - vì chỉ thứ tự tháng Một); 一天 (yì tiān) và 一本 (yì běn) đổi sang Thanh 4; 一个 (yí gè) đổi sang Thanh 2 trước Thanh 4',
    ],
    explanationVi:
      'Chữ 一 giữ nguyên Thanh 1 (yī) khi đếm số, đứng cuối hoặc chỉ số thứ tự (như 第一 dì-yī, 一月 Yīyuè - tháng Một). Khi chỉ số lượng "một", nó đổi sang Thanh 4 (yì) trước T1/T2/T3 và đổi sang Thanh 2 (yí) trước T4.',
  },
  {
    id: 'ex-py10-04',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-10',
    type: 'tone_sandhi',
    promptVi:
      'Khi gặp một câu có nhiều âm tiết Thanh 3 nằm ở các thành phần ngữ pháp khác nhau, ta có nên biến tất cả các âm tiết đứng trước thành Thanh 2 một cách máy móc không?',
    options: [
      'Không; biến điệu Thanh 3 diễn ra theo từng từ ghép và nhóm nhịp ngữ pháp (prosodic/syntactic phrasing), không áp dụng máy móc băng qua mọi ranh giới ngắt nhịp',
      'Có; cứ thấy 5 chữ Thanh 3 trong câu thì 4 chữ đầu bắt buộc biến thành Thanh 2 bất kể dấu phẩy hay ngắt nhịp',
      'Không bao giờ biến điệu nếu câu có từ 3 chữ trở lên',
      'Đổi tất cả các chữ Thanh 3 thành Thanh nhẹ',
    ],
    acceptedAnswers: [
      'Không; biến điệu Thanh 3 diễn ra theo từng từ ghép và nhóm nhịp ngữ pháp (prosodic/syntactic phrasing), không áp dụng máy móc băng qua mọi ranh giới ngắt nhịp',
    ],
    explanationVi:
      'Biến điệu hai Thanh 3 tuân theo nhóm nhịp và cấu trúc cú pháp; giữa các cụm từ có ngắt nhịp, âm tiết Thanh 3 ở cuối cụm trước thường đọc Bán thanh ba (21) thay vì nối biến điệu máy móc sang cụm sau.',
  },
  {
    id: 'ex-py10-05',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-10',
    type: 'pinyin_recognition',
    promptVi:
      'Tổng kết chính tả Pinyin: Tổ hợp nào dưới đây viết ĐÚNG toàn bộ các quy tắc chính tả Hanyu Pinyin?',
    options: [
      'nǚ\'ér (女儿 - giữ dấu chấm trên ü sau n + dấu cách âm), xuéxí (学习 - bỏ dấu chấm trên ü sau x), shuǐ (水 - viết rút gọn uei)',
      'nuér (bỏ dấu chấm sau n và bỏ dấu cách âm), xüéxí (giữ dấu chấm sau x), shǔei',
      'nǚér, xuéxí, shuěi',
      'nǔ\'ér, juéxí, suǐ',
    ],
    acceptedAnswers: [
      'nǚ\'ér (女儿 - giữ dấu chấm trên ü sau n + dấu cách âm), xuéxí (学习 - bỏ dấu chấm trên ü sau x), shuǐ (水 - viết rút gọn uei)',
    ],
    explanationVi:
      'nǚ\'ér giữ hai chấm trên ü sau n và có dấu cách âm (\') trước ér; xuéxí lược bỏ hai chấm trên ü sau x; shuǐ rút gọn từ shuei và đặt dấu thanh trên chữ cái đứng sau.',
  },
  {
    id: 'ex-py10-06',
    level: 'pinyin-0',
    lessonId: 'lesson-pinyin-10',
    type: 'minimal_pair',
    promptVi:
      'Tổng kết khẩu hình: Nhóm từ nào dưới đây đều bắt đầu bằng thanh mẫu BẬT HƠI (aspirated initials)?',
    hanziContext: '朋友 · 他 · 看 · 七 · 吃 · 菜',
    pinyinContext: 'péngyou · tā · kàn · qī · chī · cài',
    audioText: '朋友',
    options: [
      '朋友 (p), 他 (t), 看 (k), 七 (q), 吃 (ch), 菜 (c) — đủ 6 thanh mẫu bật hơi p, t, k, q, ch, c',
      '爸爸 (b), 大 (d), 高兴 (g), 家 (j), 中国 (zh), 再见 (z)',
      '妈妈 (m), 你 (n), 老师 (l), 人 (r)',
      '饭店 (f), 喝 (h), 谢谢 (x), 书 (sh), 三 (s)',
    ],
    acceptedAnswers: [
      '朋友 (p), 他 (t), 看 (k), 七 (q), 吃 (ch), 菜 (c) — đủ 6 thanh mẫu bật hơi p, t, k, q, ch, c',
    ],
    explanationVi:
      'Hệ thống Pinyin có đúng 6 thanh mẫu tắc / tắc-xát vô thanh bật hơi tạo thành 6 cặp đối lập: p (vs b), t (vs d), k (vs g), q (vs j), ch (vs zh), và c (vs z).',
  },
];

export const PINYIN_FOUNDATION_LESSONS: Lesson[] = [
  {
    id: 'lesson-pinyin-1',
    levelId: 'pinyin-0',
    order: 1,
    titleVi: 'Bài Pinyin 1: Tổng quan Hanyu Pinyin, Thanh mẫu rỗng (y, w) & Nguyên lý Bật hơi',
    subtitleVi: 'Cấu trúc âm tiết (Thanh mẫu + Vận mẫu + Thanh điệu), quy ước y/w, dấu cách âm (\') và nguyên tắc bật hơi',
    status: 'available',
    objectivesVi: [
      'Hiểu cấu trúc 3 thành phần của một âm tiết Hanyu Pinyin: Thanh mẫu (21 phụ âm đầu hoặc thanh mẫu rỗng), Vận mẫu và Thanh điệu.',
      'Hiểu bản chất chữ y và w là quy ước chính tả cho âm tiết thanh mẫu rỗng mở đầu bằng i, u, ü cùng quy tắc dấu cách âm (\').',
      'Nắm vững sự đối lập cốt lõi giữa 6 cặp âm Vô thanh Không bật hơi (b, d, g, j, zh, z) và Vô thanh Bật hơi (p, t, k, q, ch, c).',
    ],
    sections: [
      {
        headingVi: '1. Cấu trúc âm tiết Hanyu Pinyin & Thanh mẫu rỗng (Zero Initial)',
        bodyVi:
          'Mỗi chữ Hán tương ứng với một âm tiết có cấu trúc: Thanh mẫu (Initial) + Vận mẫu (Final) + Thanh điệu (Tone). Tiếng Phổ thông có 21 thanh mẫu phụ âm. Khi một âm tiết không có phụ âm đầu, ta gọi là "Thanh mẫu rỗng" (Zero Initial): (1) Các vận mẫu dòng a, o, e (như 爱 ài, 二 èr) giữ nguyên chữ viết; nếu đứng liền sau âm tiết khác trong cùng một từ thì đặt dấu cách âm (\') ở giữa (như 女儿 nǚ\'ér, 西安 Xī\'ān). (2) Các vận mẫu dòng i, u, ü đứng độc lập được viết với quy ước chính tả "y" và "w" (như 一 yī, 五 wǔ, 我 wǒ, 月 yuè).',
        examples: [
          {
            hanzi: '衣服 / 我们',
            pinyin: 'yīfu / wǒmen',
            meaningVi: 'Quần áo / Chúng tôi (quy ước chữ y cho dòng i và chữ w cho dòng u)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
          {
            hanzi: '女儿',
            pinyin: 'nǚ\'ér',
            meaningVi: 'Con gái (dùng dấu cách âm \' trước âm tiết ér mở đầu bằng e)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Nguyên tắc vàng: Vô thanh Không bật hơi vs. Vô thanh Bật hơi',
        bodyVi:
          'Trong tiếng Việt, chữ "b" và "đ" là âm hữu thanh (dây thanh quản rung mạnh). Ngược lại, trong tiếng Trung, toàn bộ 6 cặp phụ âm b/p, d/t, g/k, j/q, zh/ch, z/c ĐỀU là âm vô thanh (dây thanh không rung). Sự phân biệt nằm ở luồng hơi: nhóm (b, d, g, j, zh, z) giữ hơi không bật; nhóm (p, t, k, q, ch, c) bật luồng hơi mạnh ra khỏi miệng. Lưu ý: Mọi liên hệ với tiếng Việt chỉ là gợi ý vị trí đặt môi/lưỡi gần đúng, không phải âm tương đương hoàn toàn.',
        examples: [
          {
            hanzi: '爸爸 / 朋友',
            pinyin: 'bàba / péngyou',
            meaningVi: 'Bố (b không bật hơi) / Bạn bè (p bật hơi mạnh)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-07', 'voc-hsk1-11', 'voc-hsk1-14'],
    exerciseIds: [
      'ex-py1-01',
      'ex-py1-02',
      'ex-py1-03',
      'ex-py1-04',
      'ex-py1-05',
    ],
  },
  {
    id: 'lesson-pinyin-2',
    levelId: 'pinyin-0',
    order: 2,
    titleVi: 'Bài Pinyin 2: Nhóm Thanh mẫu Môi & Môi-răng (b, p, m, f)',
    subtitleVi: 'Phân biệt b/p/m/f, cách đọc bo/po/mo/fo và quy tắc không ghép với ü hay -ong',
    status: 'available',
    objectivesVi: [
      'Phát âm chuẩn 3 âm hai môi (b, p, m) và 1 âm môi-răng (f).',
      'Tránh lỗi đọc chữ "b" thành âm hữu thanh tiếng Việt hoặc đọc chữ "p" thành âm "ph".',
      'Nắm quy tắc kết hợp: b, p, m, f đi với "o" có độ lướt tròn môi [uɔ] và chỉ đi với "-eng", không đi với "-ong" hay "ü".',
    ],
    sections: [
      {
        headingVi: '1. Khẩu hình b [p], p [pʰ], m [m] và f [f]',
        bodyVi:
          'Với "b", hai môi khép nhẹ rồi mở ra không bật hơi (nghe gần âm p nhẹ). Với "p", hai môi khép rồi bật luồng hơi mạnh ra ngoài (không cắn môi dưới như chữ ph). Với "m", hai môi khép và hơi qua mũi. Với "f", răng cửa hàm trên chạm nhẹ môi dưới để hơi xát ra (tương ứng âm ph).',
        examples: [
          {
            hanzi: '爸爸 / 妈妈',
            pinyin: 'bàba / māma',
            meaningVi: 'Bố / Mẹ',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
          {
            hanzi: '朋友 / 饭店',
            pinyin: 'péngyou / fàndiàn',
            meaningVi: 'Bạn bè (p hai môi bật hơi) / Nhà hàng (f môi-răng)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Quy tắc ghép vần của nhóm b, p, m, f',
        bodyVi:
          'Khi b, p, m, f ghép với vận mẫu tròn môi "o" (bo, po, mo, fo), ở giữa có âm đệm lướt tròn môi nhẹ [uɔ]. Ngoài ra, trong bảng âm tiết chuẩn, b, p, m, f chỉ kết hợp với vận mẫu mũi sau "-eng" (như 朋友 péngyou), tuyệt đối không có âm tiết "bong, pong, mong, fong" và không bao giờ ghép với nguyên âm tròn môi "ü".',
        examples: [
          {
            hanzi: '不客气 / 米饭',
            pinyin: 'bú kèqi / mǐfàn',
            meaningVi: 'Đừng khách sáo / Cơm',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-03', 'voc-hsk1-14', 'voc-hsk1-25'],
    exerciseIds: [
      'ex-py2-01',
      'ex-py2-02',
      'ex-py2-03',
      'ex-py2-04',
      'ex-py2-05',
    ],
  },
  {
    id: 'lesson-pinyin-3',
    levelId: 'pinyin-0',
    order: 3,
    titleVi: 'Bài Pinyin 3: Nhóm Thanh mẫu Đầu lưỡi giữa (d, t, n, l)',
    subtitleVi: 'Đối lập d/t, phân biệt âm mũi n và âm bên l, quy tắc giữ dấu hai chấm trên nǚ/lǚ',
    status: 'available',
    objectivesVi: [
      'Phát âm chuẩn cặp âm đầu lưỡi chạm lợi trên: "d" [t] (không bật hơi) và "t" [tʰ] (bật hơi mạnh).',
      'Phân biệt rõ đường thoát hơi qua mũi của "n" [n] và qua hai bên cạnh lưỡi của "l" [l].',
      'Hiểu lý do bắt buộc giữ nguyên hai dấu chấm trên chữ ü khi đi sau n và l (nǚ 女, lǚ 旅).',
    ],
    sections: [
      {
        headingVi: '1. Cặp đối lập d [t] và t [tʰ]',
        bodyVi:
          'Đặt đầu lưỡi chạm vào lợi trên (ngay sau răng cửa hàm trên). Với "d", hạ đầu lưỡi xuống gọn và KHÔNG bật hơi (vị trí giống âm "t" tiếng Việt; tuyệt đối không đọc thành chữ "đ" tiếng Việt). Với "t", bật luồng hơi mạnh từ đầu lưỡi ra ngoài (gần âm "th" nhưng hơi bật sắc hơn).',
        examples: [
          {
            hanzi: '大 / 他',
            pinyin: 'dà / tā',
            meaningVi: 'To lớn (d không bật hơi) / Anh ấy (t bật hơi)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
          {
            hanzi: '对不起 / 听',
            pinyin: 'duìbuqǐ / tīng',
            meaningVi: 'Xin lỗi / Nghe',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Phân biệt n / l và quy tắc viết nǚ, lǚ',
        bodyVi:
          'Với "n" (你 nǐ), đầu lưỡi chạm lợi trên và luồng hơi đi qua mũi. Với "l" (老师 lǎoshī, 来 lái), luồng hơi đi qua hai bên cạnh lưỡi. Đặc biệt, vì n và l ghép được với cả "u" (nu, lu) lẫn "ü" (nü, lü), nên khi viết với ü bắt buộc phải giữ nguyên hai dấu chấm trên đầu (như 女 nǚ).',
        examples: [
          {
            hanzi: '你 / 老师',
            pinyin: 'nǐ / lǎoshī',
            meaningVi: 'Bạn / Giáo viên',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-04', 'voc-hsk1-08', 'voc-hsk1-09', 'voc-hsk1-13'],
    exerciseIds: [
      'ex-py3-01',
      'ex-py3-02',
      'ex-py3-03',
      'ex-py3-04',
      'ex-py3-05',
    ],
  },
  {
    id: 'lesson-pinyin-4',
    levelId: 'pinyin-0',
    order: 4,
    titleVi: 'Bài Pinyin 4: Nhóm Thanh mẫu Cuống lưỡi (g, k, h)',
    subtitleVi: 'Cấu âm cuống lưỡi - ngạc mềm, độ bật hơi của k và quy tắc không đi với i, ü',
    status: 'available',
    objectivesVi: [
      'Phát âm chuẩn âm tắc cuống lưỡi không bật hơi "g" [k] và âm tắc cuống lưỡi bật hơi mạnh "k" [kʰ].',
      'Phát âm đúng độ ma sát cuống lưỡi của âm "h" [x] (như trong 喝 hē, 好 hǎo, 汉语 Hànyǔ).',
      'Nắm quy tắc kết hợp âm tiết: g, k, h chỉ đi với dòng a, e, u; không bao giờ đứng trước i hoặc ü.',
    ],
    sections: [
      {
        headingVi: '1. Ba thanh mẫu cuống lưỡi g [k], k [kʰ], h [x]',
        bodyVi:
          'Nâng phần cuống lưỡi (gốc lưỡi) lên chạm hoặc tiến gần ngạc mềm: (1) "g" chạm ngạc mềm rồi mở ra KHÔNG bật hơi (gần âm c/k tiếng Việt, không đọc rung cổ như g/gh tiếng Việt); (2) "k" chạm ngạc mềm rồi BẬT HƠI mạnh ra từ họng; (3) "h" nâng cuống lưỡi gần ngạc mềm để luồng hơi ma sát đi ra rõ ràng.',
        examples: [
          {
            hanzi: '高兴 / 看',
            pinyin: 'gāoxìng / kàn',
            meaningVi: 'Vui vẻ (g không bật hơi) / Xem, đọc (k bật hơi mạnh)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
          {
            hanzi: '喝 / 汉语',
            pinyin: 'hē / Hànyǔ',
            meaningVi: 'Uống / Tiếng Trung (h xát cuống lưỡi)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Giới hạn kết hợp âm tiết của g, k, h',
        bodyVi:
          'Trong hệ thống âm tiết tiếng Phổ thông, g, k, h kết hợp với vận mẫu dòng a, e, u (như ga, ge, gu, guo, kai, kan, kuai, he, hao, hui), nhưng KHÔNG BAO GIỜ kết hợp với vận mẫu dòng i hoặc ü.',
        examples: [
          {
            hanzi: '中国',
            pinyin: 'Zhōngguó',
            meaningVi: 'Trung Quốc (g + uo → guó)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-16', 'voc-hsk1-17', 'voc-hsk1-20', 'voc-hsk1-22'],
    exerciseIds: [
      'ex-py4-01',
      'ex-py4-02',
      'ex-py4-03',
      'ex-py4-04',
      'ex-py4-05',
    ],
  },
  {
    id: 'lesson-pinyin-5',
    levelId: 'pinyin-0',
    order: 5,
    titleVi: 'Bài Pinyin 5: Nhóm Thanh mẫu Mặt lưỡi (j, q, x)',
    subtitleVi: 'Định vị đầu lưỡi ở răng cửa dưới, phân biệt j/q/x và quy tắc chỉ đi với i, ü',
    status: 'available',
    objectivesVi: [
      'Đặt đúng khẩu hình mặt lưỡi: đầu lưỡi hạ xuống chạm mặt sau răng cửa dưới, mặt lưỡi nâng sát ngạc cứng.',
      'Phân biệt rõ "j" [tɕ] (không bật hơi), "q" [tɕʰ] (bật hơi mạnh) và "x" [ɕ] (xát mặt lưỡi êm).',
      'Hiểu quy tắc kết hợp: j, q, x chỉ đi với i và ü (và bỏ hai dấu chấm trên ü khi viết thành ju, qu, xu).',
    ],
    sections: [
      {
        headingVi: '1. Kỹ thuật đặt đầu lưỡi ở răng cửa dưới cho j, q, x',
        bodyVi:
          'Sai lầm thường gặp nhất là cong đầu lưỡi lên khi đọc j, q, x. Kỹ thuật đúng: Hãy đặt đầu lưỡi tựa nhẹ vào mặt sau của hàm răng cửa DƯỚI, sau đó nâng phần mặt lưỡi lên áp sát ngạc cứng. "j" giữ hơi không bật; "q" giữ nguyên vị trí lưỡi đó nhưng bật luồng hơi mạnh qua khe mặt lưỡi; "x" để luồng hơi xát êm qua khe mặt lưỡi.',
        examples: [
          {
            hanzi: '家 / 七 / 谢谢',
            pinyin: 'jiā / qī / xièxie',
            meaningVi: 'Gia đình (j) / Số 7 (q bật hơi) / Cảm ơn (x xát mặt lưỡi)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Quy tắc kết hợp độc quyền với dòng i và ü',
        bodyVi:
          'Ba thanh mẫu j, q, x CHỈ kết hợp với các vận mẫu bắt đầu bằng nguyên âm cao i hoặc ü. Chúng không bao giờ đi với u [u], a, o, e trực tiếp. Vì j, q, x không bao giờ đi với u, nên khi ghép với ü (jü, qü, xü), chữ viết Pinyin lược bỏ hai dấu chấm thành ju, qu, xu nhưng bắt buộc đọc tròn môi ü.',
        examples: [
          {
            hanzi: '去 / 学习 / 喜欢',
            pinyin: 'qù / xuéxí / xǐhuan',
            meaningVi: 'Đi (q + ü) / Học tập (x + üe) / Thích (x + i)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: [
      'voc-hsk1-02',
      'voc-hsk1-15',
      'voc-hsk1-18',
      'voc-hsk1-33',
      'voc-hsk1-34',
    ],
    exerciseIds: [
      'ex-py5-01',
      'ex-py5-02',
      'ex-py5-03',
      'ex-py5-04',
      'ex-py5-05',
    ],
  },
  {
    id: 'lesson-pinyin-6',
    levelId: 'pinyin-0',
    order: 6,
    titleVi: 'Bài Pinyin 6: Âm Cuộn lưỡi (zh, ch, sh, r) & Âm Đầu lưỡi trước (z, c, s)',
    subtitleVi: 'Đối lập cong lưỡi vs thẳng lưỡi, tránh lỗi đọc chữ c thành k, và nguyên âm đầu lưỡi -i',
    status: 'available',
    objectivesVi: [
      'Phân biệt dứt khoát nhóm cuộn lưỡi (zh, ch, sh, r — đầu lưỡi cong lên ngạc cứng) và nhóm đầu lưỡi thẳng (z, c, s — đầu lưỡi duỗi thẳng sau răng cửa trên).',
      'Phát âm đúng thanh mẫu "c" [tsʰ] (đầu lưỡi thẳng bật hơi) và "r" [ʐ/ɻ] (cuộn lưỡi hữu thanh êm).',
      'Nắm quy tắc chữ "i" sau zh/ch/sh/r và z/c/s là nguyên âm đầu lưỡi ([ʅ] / [ɿ]), giữ nguyên lưỡi để ngân âm.',
    ],
    sections: [
      {
        headingVi: '1. Nhóm Cuộn lưỡi (zh, ch, sh, r) vs Nhóm Đầu lưỡi thẳng (z, c, s)',
        bodyVi:
          'Với zh, ch, sh, r: đầu lưỡi phải CONG LÊN hướng về ngạc cứng (zh không bật hơi, ch bật hơi mạnh, sh xát hơi vô thanh, r rung dây thanh hữu thanh êm). Với z, c, s: đầu lưỡi DUỖI THẲNG chạm hoặc tiến sát mặt sau răng cửa trên (z không bật hơi, c bật hơi mạnh qua kẽ răng cửa, s xát hơi thẳng lưỡi). Lưu ý: Tuyệt đối không đọc chữ "c" (như 菜 cài) thành âm "c/k" tiếng Việt!',
        examples: [
          {
            hanzi: '中国 / 吃 / 书',
            pinyin: 'Zhōngguó / chī / shū',
            meaningVi: 'Trung Quốc (zh) / Ăn (ch bật hơi) / Sách (sh) — đều cong đầu lưỡi',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
          {
            hanzi: '再见 / 菜',
            pinyin: 'zàijiàn / cài',
            meaningVi: 'Tạm biệt (z thẳng lưỡi không bật hơi) / Món ăn (c thẳng lưỡi bật hơi)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Nguyên âm đầu lưỡi -i trong zhi, chi, shi, ri và zi, ci, si',
        bodyVi:
          'Khi chữ "i" đứng ngay sau 7 thanh mẫu zh, ch, sh, r, z, c, s (ví dụ: 吃 chī, 是 shì, 字 zì, 四 sì), nó KHÔNG đọc là âm [i] căng môi, mà là nguyên âm đầu lưỡi: sau khi phát âm phụ âm đầu, bạn giữ nguyên vị trí lưỡi đó và ngân dây thanh quản (âm nghe gần với chữ "ư" phát ra tại đầu lưỡi).',
        examples: [
          {
            hanzi: '是 / 茶',
            pinyin: 'shì / chá',
            meaningVi: 'Là (shi ngân ở vị trí cuộn lưỡi) / Trà (ch bật hơi + a)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: [
      'voc-hsk1-06',
      'voc-hsk1-19',
      'voc-hsk1-21',
      'voc-hsk1-23',
      'voc-hsk1-31',
    ],
    exerciseIds: [
      'ex-py6-01',
      'ex-py6-02',
      'ex-py6-03',
      'ex-py6-04',
      'ex-py6-05',
    ],
  },
  {
    id: 'lesson-pinyin-7',
    levelId: 'pinyin-0',
    order: 7,
    titleVi: 'Bài Pinyin 7: Vận mẫu đơn (a, o, e, i, u, ü) & Vận mẫu cuốn lưỡi er',
    subtitleVi: 'Làm chủ 6 nguyên âm đơn, hai biến thể của e, khẩu hình tròn môi cố định của ü và âm cuốn lưỡi er/儿',
    status: 'available',
    objectivesVi: [
      'Phát âm chuẩn 6 vận mẫu đơn a, o, e, i, u, ü với độ mở miệng và vị trí lưỡi chính xác.',
      'Giữ môi tròn cố định khi phát âm "ü" [y] và phân biệt hai biến thể của "e" ([ɤ] trong hē vs [ɛ] trong xiè).',
      'Phát âm được vận mẫu cuốn lưỡi độc lập "er" (二 èr, 儿子 érzi) và âm hóa nhi "儿" (一点儿 yìdiǎnr).',
    ],
    sections: [
      {
        headingVi: '1. Sáu nguyên âm đơn a, o, e, i, u, ü',
        bodyVi:
          'Khẩu hình 6 nguyên âm đơn giảm dần độ mở miệng: "a" mở rộng tự nhiên; "o" tròn môi; "e" không tròn môi, nâng gốc lưỡi đọc chuyển từ ư sang ơ [ɤ]; "i" kéo khóe miệng sang hai bên; "u" chu tròn môi nhỏ; và "ü" [y] kết hợp vị trí lưỡi của "i" với đôi môi chu tròn cố định của "u" (giữ môi tròn từ đầu đến cuối, không đọc trượt thành "uy").',
        examples: [
          {
            hanzi: '喝 / 去 / 水',
            pinyin: 'hē / qù / shuǐ',
            meaningVi: 'Uống (e [ɤ]) / Đi (q + ü [y]) / Nước',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Vận mẫu cuốn lưỡi "er" và hiện tượng Âm hóa nhi (儿化)',
        bodyVi:
          'Vận mẫu "er" được tạo bằng cách phát âm nguyên âm giữa [ə] đồng thời cuộn đầu lưỡi lên hướng ngạc cứng. "er" luôn đứng độc lập làm âm tiết thanh mẫu rỗng (như 二 èr - số 2, 儿子 érzi - con trai). Khi chữ 儿 gắn vào cuối một âm tiết khác làm hậu tố (như 一点儿 yìdiǎnr - một chút, 哪儿 nǎr - ở đâu), nó hòa làm một với vận mẫu đứng trước bằng động tác cuộn lưỡi ở cuối âm.',
        examples: [
          {
            hanzi: '他 / 她',
            pinyin: 'tā / tā',
            meaningVi: 'Anh ấy / Cô ấy (nguyên âm đơn a mở rộng)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-10', 'voc-hsk1-22', 'voc-hsk1-24', 'voc-hsk1-33'],
    exerciseIds: [
      'ex-py7-01',
      'ex-py7-02',
      'ex-py7-03',
      'ex-py7-04',
      'ex-py7-05',
    ],
  },
  {
    id: 'lesson-pinyin-8',
    levelId: 'pinyin-0',
    order: 8,
    titleVi: 'Bài Pinyin 8: Vận mẫu Kép, Vận mẫu Mũi (-n vs -ng) & Rút gọn iu, ui, un',
    subtitleVi: 'Nguyên âm đôi/ba, phân biệt âm mũi đầu lưỡi -n với cuống lưỡi -ng (không mím môi) và iu/ui/un',
    status: 'available',
    objectivesVi: [
      'Phát âm mượt các vận mẫu kép (ai, ei, ao, ou, ia, ie, ua, uo, üe, iao, uai) và nhận diện biến thể [ɛ] trong ian/üan.',
      'Hiểu bản chất 3 vận mẫu viết rút gọn: iou → -iu, uei → -ui, uen → -un và quy tắc đặt dấu thanh ở chữ cái đứng sau.',
      'Phân biệt rõ vận mẫu mũi trước (-n: đầu lưỡi chạm lợi trên) và vận mẫu mũi sau (-ng: cuống lưỡi nâng, miệng mở, tuyệt đối không khép môi).',
    ],
    sections: [
      {
        headingVi: '1. Vận mẫu kép và 3 vận mẫu rút gọn -iu, -ui, -un',
        bodyVi:
          'Khi có thanh mẫu phụ âm đứng trước, ba vận mẫu iou, uei, uen được viết rút gọn thành -iu (như 六 liù, 九 jiǔ), -ui (như 水 shuǐ, 对不起 duìbuqǐ) và -un. Khi đọc, nguyên âm chính ở giữa vẫn lướt nhẹ qua. Đặc biệt, dấu thanh điệu của -iu và -ui luôn được đặt trên chữ cái nguyên âm đứng SAU (liù, shuǐ).',
        examples: [
          {
            hanzi: '水 / 对不起',
            pinyin: 'shuǐ / duìbuqǐ',
            meaningVi: 'Nước (sh + uei) / Xin lỗi (d + uei) — dấu thanh đặt trên chữ i',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Phân biệt vận mẫu mũi trước (-n) và vận mẫu mũi sau (-ng)',
        bodyVi:
          'Với nhóm "-n" (an, en, in, un, ün, ian, uan, üan): kết thúc âm bằng cách đưa đầu lưỡi chạm mặt sau lợi trên. Riêng "ian" (như 今天 jīntiān, 明天 míngtiān) và "üan", chữ a ở giữa đọc nghiêng về [ɛ] ("i-en"). Với nhóm "-ng" (ang, eng, ing, ong, iang, uang, iong): hạ đầu lưỡi, nâng cuống lưỡi chạm ngạc mềm và GIỮ MIỆNG MỞ (không khép hai môi ở cuối âm -ong hay -ang như tiếng Việt).',
        examples: [
          {
            hanzi: '今天 / 明天 / 中国',
            pinyin: 'jīntiān / míngtiān / Zhōngguó',
            meaningVi: 'Hôm nay (-in & -ian) / Ngày mai (-ing & -ian) / Trung Quốc (-ong giữ miệng mở)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-16', 'voc-hsk1-24', 'voc-hsk1-28', 'voc-hsk1-29'],
    exerciseIds: [
      'ex-py8-01',
      'ex-py8-02',
      'ex-py8-03',
      'ex-py8-04',
      'ex-py8-05',
    ],
  },
  {
    id: 'lesson-pinyin-9',
    levelId: 'pinyin-0',
    order: 9,
    titleVi: 'Bài Pinyin 9: Bốn Thanh điệu chính, Bán thanh ba (Half-Third) & Thanh nhẹ',
    subtitleVi: 'Cao độ 5 bậc (55, 35, 214/21, 51), bí quyết đọc Bán thanh ba tự nhiên và quy luật cao độ Thanh nhẹ',
    status: 'available',
    objectivesVi: [
      'Làm chủ đường nét cao độ 5 bậc của 4 thanh điệu chính: Thanh 1 (55), Thanh 2 (35), Thanh 3 (214) và Thanh 4 (51).',
      'Áp dụng "Bán thanh ba" (Half-third tone 21) khi Thanh 3 đứng trước Thanh 1, 2, 4 và Thanh nhẹ.',
      'Phát âm đúng Thanh nhẹ (Khinh thanh) với độ dài ngắn và cao độ phụ thuộc vào âm tiết đứng trước.',
    ],
    sections: [
      {
        headingVi: '1. Bốn Thanh điệu chính và Bán thanh ba (Half-third tone 21)',
        bodyVi:
          'Thanh 1 (55) cao và ngang bằng; Thanh 2 (35) vút từ trung bình lên cao; Thanh 4 (51) rơi dứt khoát từ đỉnh cao nhất xuống thấp nhất. Riêng Thanh 3 có hai dạng phát âm: (1) Thanh 3 đầy đủ (214) chỉ đọc khi đứng độc lập hoặc cuối câu có nhấn mạnh; (2) Bán thanh ba (21): khi đứng trước Thanh 1, 2, 4 hoặc Thanh nhẹ (như 老师 lǎoshī, 每天 měitiān, 喜欢 xǐhuan), ta CHỈ ĐỌC phần hạ giọng trầm xuống (2 → 1) mà không ngân ngoắc lên 4.',
        examples: [
          {
            hanzi: '老师 / 每天',
            pinyin: 'lǎoshī / měitiān',
            meaningVi: 'Giáo viên / Mỗi ngày (lǎo và měi đứng trước Thanh 1 nên đọc Bán thanh ba 21)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Thanh nhẹ (Khinh thanh — Neutral Tone)',
        bodyVi:
          'Thanh nhẹ không mang dấu thanh điệu trên chữ cái và đọc ngắn, nhẹ. Cao độ của nó phụ thuộc vào âm tiết đứng ngay trước: sau Thanh 1, 2, 4 thì âm thanh nhẹ hạ thấp xuống (như 妈妈 māma, 朋友 péngyou, 爸爸 bàba); riêng sau Thanh 3 (vốn đã hạ trầm ở mức 21 như 喜欢 xǐhuan), âm thanh nhẹ được nâng nhẹ lên mức trung-cao.',
        examples: [
          {
            hanzi: '喜欢 / 学生',
            pinyin: 'xǐhuan / xuésheng',
            meaningVi: 'Thích (T3 + thanh nhẹ) / Học sinh (T2 + thanh nhẹ)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-12', 'voc-hsk1-13', 'voc-hsk1-30', 'voc-hsk1-34'],
    exerciseIds: [
      'ex-py9-01',
      'ex-py9-02',
      'ex-py9-03',
      'ex-py9-04',
      'ex-py9-05',
    ],
  },
  {
    id: 'lesson-pinyin-10',
    levelId: 'pinyin-0',
    order: 10,
    titleVi: 'Bài Pinyin 10: Quy tắc Chính tả, Biến điệu (3+3, 不, 一) & Tổng kết Ngữ âm',
    subtitleVi: 'Phân biệt Pinyin từ điển và phát âm ngữ cảnh, ranh giới biến điệu Thanh 3, ngoại lệ của 一 và bài kiểm tra tổng hợp',
    status: 'available',
    objectivesVi: [
      'Phân biệt chuẩn xác Pinyin gốc từ điển (Lexical Pinyin) và phát âm thực tế trong ngữ cảnh (Contextual Pronunciation).',
      'Áp dụng đúng quy tắc biến điệu hai Thanh 3 (3+3 → 2+3 theo nhóm nhịp), biến điệu của 不 (bù → bú trước T4) và biến điệu của 一 (yī → yì/yí kèm các ngoại lệ giữ nguyên yī).',
      'Tổng hợp toàn bộ quy tắc đặt dấu thanh điệu (a > o > e > i/u/ü), lược bỏ dấu chấm trên ü sau j/q/x/y và hoàn thành bài đánh giá ngữ âm.',
    ],
    sections: [
      {
        headingVi: '1. Biến điệu hai Thanh 3 và Ranh giới nhóm nhịp ngữ pháp',
        bodyVi:
          'Khi hai âm tiết Thanh 3 đứng liền nhau trong cùng một từ hoặc nhóm nhịp chặt (như 你好 nǐ hǎo, 水果 shuǐguǒ), âm tiết đầu phát âm đổi thành Thanh 2 (ní hǎo, shuíguǒ), còn chữ viết Pinyin từ điển vẫn giữ nguyên dấu Thanh 3. Lưu ý: Trong câu dài có nhiều âm tiết Thanh 3, biến điệu diễn ra theo từng cụm từ/nhóm nhịp ngữ pháp chứ không áp dụng máy móc băng qua mọi ranh giới ngắt câu.',
        examples: [
          {
            hanzi: '你好',
            pinyin: 'nǐ hǎo',
            contextualPinyin: 'ní hǎo',
            meaningVi: 'Xin chào (Pinyin từ điển: nǐ hǎo · Phát âm ngữ cảnh: ní hǎo)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
      {
        headingVi: '2. Biến điệu của 不 (bù) và 一 (yī) kèm Ngoại lệ',
        bodyVi:
          '1) Chữ 不 (bù - Thanh 4) giữ nguyên "bù" trước Thanh 1, 2, 3 (不吃 bù chī, 不好 bù hǎo), và CHỈ đổi thành Thanh 2 ("bú") khi đứng trước âm tiết Thanh 4 (不是 bú shì, 不客气 bú kèqi, 不去 bú qù). 2) Chữ 一 (yī - Thanh 1) giữ nguyên "yī" khi đếm số, đứng cuối, hoặc chỉ số thứ tự (第一 dì-yī, 一月 Yīyuè - tháng Một); khi chỉ số lượng "một", nó đổi thành Thanh 4 ("yì") trước T1/T2/T3 (一天 yì tiān, 一本 yì běn) và đổi thành Thanh 2 ("yí") trước T4 (一个 yí gè, 一块 yí kuài).',
        examples: [
          {
            hanzi: '不是 / 不客气',
            pinyin: 'bù shì / bù kèqi',
            contextualPinyin: 'bú shì / bú kèqi',
            meaningVi: 'Không phải / Đừng khách sáo (bù biến điệu thành bú trước Thanh 4)',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
          {
            hanzi: '一天 / 一个 / 一月',
            pinyin: 'yī tiān / yī gè / Yīyuè',
            contextualPinyin: 'yì tiān / yí gè / Yīyuè (giữ T1 vì chỉ tháng Một)',
            meaningVi: 'Một ngày / Một cái / Tháng Một',
            audioTypeLabelVi: 'Nghe từ mẫu',
          },
        ],
      },
    ],
    vocabIds: ['voc-hsk1-01', 'voc-hsk1-03', 'voc-hsk1-31', 'voc-hsk1-32'],
    exerciseIds: [
      'ex-py10-01',
      'ex-py10-02',
      'ex-py10-03',
      'ex-py10-04',
      'ex-py10-05',
      'ex-py10-06',
    ],
  },
];
