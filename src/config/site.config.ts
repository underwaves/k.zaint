export type AccentTone = 'pink' | 'blue';

export type ContactPlatform = 'discord' | 'line' | 'facebook' | 'instagram' | 'other';

export interface StoreInfoConfig {
  bannerPrefix: string;
  bannerTitle: string;
  name: string;
  announcementBadge: string;
  description: string;
  footerText: string;
  bannerImageUrl: string;
  logoImageUrl: string;
  bgmUrl: string;
  discordShareUrl: string;
  discordShareSubtitle: string;
}

export interface BankAccountItem {
  id: string;
  enabled: boolean;
  channelName: string;
  accountNumber: string;
  accountName: string;
  badgeColor: AccentTone;
}

export interface WalletFeeItem {
  id: string;
  range: string;
  fee: string;
}

export interface PaymentConfig {
  accounts: BankAccountItem[];
  qrImageUrl: string;
  walletFees: WalletFeeItem[];
  transferRules: string[];
}

export interface ContactChannelItem {
  id: string;
  platform: ContactPlatform;
  enabled: boolean;
  label: string;
  displayValue: string;
  url: string;
  buttonText: string;
}

export interface RuleSubSection {
  id: string;
  heading: string;
  items: string[];
}

export interface RuleCategory {
  id: string;
  pillLabel: string;
  title: string;
  defaultOpen?: boolean;
  sections: RuleSubSection[];
  alerts: string[];
}

export interface SiteConfig {
  store: StoreInfoConfig;
  payment: PaymentConfig;
  contacts: ContactChannelItem[];
  rules: RuleCategory[];
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  store: {
    bannerPrefix: 'sweet middleman',
    bannerTitle: 'ZAINT',
    name: '@Zaint',
    announcementBadge: 'ประกาศจากทางร้าน ♡ รับกลางเดิมพัน',
    description:
      'รับเป็นคนกลางเดิมพัน ฟีฟาย, เปส, เป่า, แคง, บอล รวมถึงส่งของขวัญและบัตรเปลี่ยนชื่อ',
    footerText: 'ขอบคุณที่ใช้บริการ @Zaint · Middleman Hub',
    bannerImageUrl: '',
    logoImageUrl: '',
    bgmUrl: '',
    discordShareUrl: 'https://discord.gg/',
    discordShareSubtitle: 'ห้องแชร์จอเช็กและส่งหลักฐาน',
  },
  payment: {
    accounts: [
      {
        id: 'acc-promptpay',
        enabled: true,
        channelName: 'พร้อมเพย์ / ธนาคาร',
        accountNumber: '000-0-00000-0',
        accountName: 'รอระบุชื่อบัญชี (@Zaint)',
        badgeColor: 'blue',
      },
      {
        id: 'acc-truemoney',
        enabled: true,
        channelName: 'ทรูมันนี่ วอเลท',
        accountNumber: '080-000-0000',
        accountName: 'รอระบุชื่อบัญชี (@Zaint)',
        badgeColor: 'pink',
      },
    ],
    qrImageUrl: '',
    walletFees: [
      { id: 'fee-1', range: '1 - 40', fee: '1' },
      { id: 'fee-2', range: '41 - 80', fee: '2' },
      { id: 'fee-3', range: '81 - 99', fee: '3' },
      { id: 'fee-4', range: '100 - 150', fee: '5' },
      { id: 'fee-5', range: '151 - 200', fee: '6' },
      { id: 'fee-6', range: '201 - 250', fee: '7' },
      { id: 'fee-7', range: '251 - 300', fee: '8' },
      { id: 'fee-8', range: '301 - 400', fee: '10' },
      { id: 'fee-9', range: '401 - 500', fee: '15' },
      { id: 'fee-10', range: '500+', fee: '20' },
    ],
    transferRules: [
      'โอนครบสองทีมแล้วยก หักทีมที่ยก 5 คุยกฎไม่ลงตัวหักคู่',
      'หักเนียม ไม่โอนเนียม หักจากชื่อกลุ่มทุกกรณี',
      'เวลาในการค้าน 30 นาที นับทีละเรื่อง นับค้านล่าสุดจบเกม',
      'ไม่มีการค้าน หรือถามไม่ตอบ 3 นาที โอนให้ฝั่งชนะ',
    ],
  },
  contacts: [
    {
      id: 'ct-discord',
      platform: 'discord',
      enabled: true,
      label: 'Discord (ดิสสำหรับแชร์จอ)',
      displayValue: 'discord.gg/zaint',
      url: 'https://discord.gg/',
      buttonText: 'เข้าดิสคอร์ด',
    },
    {
      id: 'ct-line',
      platform: 'line',
      enabled: true,
      label: 'LINE Official / ID',
      displayValue: '@zaint',
      url: 'https://line.me/ti/p/~zaint',
      buttonText: 'เพิ่มเพื่อนใน LINE',
    },
    {
      id: 'ct-facebook',
      platform: 'facebook',
      enabled: true,
      label: 'Facebook',
      displayValue: 'Zaint Middleman',
      url: 'https://facebook.com/',
      buttonText: 'เปิด Facebook',
    },
    {
      id: 'ct-instagram',
      platform: 'instagram',
      enabled: true,
      label: 'Instagram',
      displayValue: '@zaint',
      url: 'https://instagram.com/',
      buttonText: 'เปิด Instagram',
    },
  ],
  rules: [
    {
      id: 'central',
      pillLabel: 'กฎกลาง',
      title: 'กฎกลางและกฎปืน',
      defaultOpen: true,
      sections: [
        {
          id: 'central-main',
          heading: '',
          items: [
            'ไม่ถืออะไรเลยไม่หัก ไม่ว่ากฎใด',
            'บังคับถือ: ถือปืนอื่นนอกจากภาพที่กำหนดหัก (ยกเว้นแจ้งเพิ่ม) ปืนพกถือไม่หัก ยิงไม่หัก และหมัดทำดาเมจไม่หัก',
            'บังคับใช้ / เล่น / ล้วน: ใช้ได้เฉพาะตามที่กำหนด ถือปืนอื่นนอกจากภาพหัก (ยกเว้นแจ้งเพิ่ม) ปืนพกถือไม่หัก แต่ยิงหัก และหมัดทำดาเมจหัก',
            'กฎสร้างห้องผิด: ตัวปรับหัว / หัวปรับตัว หรือไม่ปิดค่าสกินปืน — สกอร์ 1–0 ไม่นับ ให้รีที่ 0–0 แต่หากสกอร์เกิน 1–0 ให้นับ',
            'ห้องที่มีรองเท้าหรือของอื่นให้ซื้อและไม่มีกฎแบน ใช้ได้โดยไม่หัก',
            'ห้องที่มีของดรอปจากเกม (แอร์ดรอป หรือของตามพื้นที่ดรอปในเกม) ใช้แล้วหัก',
            'ต้องแจ้งกฎก่อนกด ข้อความที่แจ้งหลังจากนั้นหรือแก้ไขภายหลังไม่นับทุกกรณี ให้ยึดข้อความล่าสุด รวมถึงกรณีปักหมุด',
          ],
        },
      ],
      alerts: [],
    },
    {
      id: 'check',
      pillLabel: 'กฎเช็ก',
      title: 'กฎเช็ก',
      defaultOpen: false,
      sections: [
        {
          id: 'check-main',
          heading: '',
          items: [
            'ต้องรับทราบและเข้าสายแชร์จอภายใน 5 นาที',
            'หากจอดับหรือหลุดระหว่างเช็ก ต่อได้ไม่เกิน 2 นาที โดยคนเช็กต้องแท็กตามในกลุ่มเท่านั้น (ไม่แท็กตาม = ไม่ปรับ)',
            'ระบุให้ชัดว่าเช็กใครบ้างและกี่คน แชร์จอค้างไว้ทุกคน และเช็กทีละคน',
            'คนเช็กต้องอัดคลิปตั้งแต่เริ่มเช็ก การอัดเฉพาะตอนออกสายไม่นับเป็นหลักฐาน',
            'คำสั่งปิดจอต้องอยู่ในกลุ่มหรือได้ยินเสียงสั่งปิดจอในคลิป และการเช็กต้องทำในสาย (หากไม่สะดวกเช็กใน Discord) หากเข้าไม่ได้ให้ส่งหลักฐาน',
            'ห้ามลบหรือดาวน์โหลดสิ่งใดระหว่างเช็กโดยไม่ถามกลางก่อน หากไม่ทำตามให้แท็กกลาง และเมื่อกลางสั่งแล้วไม่ทำภายใน 5 นาทีจึงปรับ; การเช็กวนไม่ปรับ',
          ],
        },
      ],
      alerts: [],
    },
    {
      id: 'ban',
      pillLabel: 'ติดดำ / โดนแบน',
      title: 'กรณีติดดำหรือโดนแบน',
      defaultOpen: false,
      sections: [
        {
          id: 'ban-black',
          heading: 'กรณีติดดำ !',
          items: [
            'ก่อนเล่น: เปลี่ยนรหัสมาเล่นได้',
            'ระหว่างเกม: หากเข้ารหัสเดิมเพื่อเอาย้อนได้ครบ ไม่ปรับ และเปลี่ยนรหัสมาเล่นต่อได้ (ต้องส่งย้อนครบเท่านั้น)',
            'หลังเกม: สามารถเอาย้อนได้ตามปกติ ไม่ปรับ',
          ],
        },
        {
          id: 'ban-banned',
          heading: 'กรณีโดนแบน !!',
          items: [
            'ก่อนเล่น หรือสกอร์ 0–0 (ยังไม่เล่น): เปลี่ยนรหัสมาเล่นได้',
            'กลางเกม: หากเข้ารหัสเดิมไม่ได้และเอาย้อนจากรหัสที่เล่นไม่ได้ ให้ปรับ',
            'หลังเกม (ระหว่างค้านหรือเช็ก): หากโดนระหว่างค้านหรือเช็ก ให้ปรับทุกกรณี',
            'หลังเกม (ค้านเสร็จแล้ว): หากค้านเสร็จเรียบร้อยแล้ว และฝั่งแพ้เงียบเกิน 3 นาที ไม่ปรับ',
          ],
        },
      ],
      alerts: [
        'การทำย้อนต้องทำจากรหัสที่ใช้เล่นเท่านั้น ใช้คลิปอัดจอหรืออัลบั้มรวมหลายรหัสแทนไม่ได้',
        'เพิ่มเติม: หากติดดำกลางเกมและอีกทีมยินยอมให้เปลี่ยนรหัสเล่น ต้องอัดตั้งแต่เข้ารหัสที่ติดดำเพื่อเอาย้อน แล้วสลับไปยังรหัสล่าสุดที่เล่น (ป้องกันร่างสิง)',
      ],
    },
    {
      id: 'objection',
      pillLabel: 'กฎค้าน & ร่างสิง',
      title: 'กฎค้านและร่างสิง',
      defaultOpen: false,
      sections: [
        {
          id: 'obj-invalid',
          heading: 'การค้านและรายการที่ไม่นับ',
          items: [
            'หนึ่งเกมค้านได้หนึ่งครั้ง; รายการค้านที่ไม่นับมี แบนรี, แบนคืน, แบนออก, แบนยก, แบนเช็ก, แบนหมก, แบนค้าน, แบนไอ 7 และไอ 8',
            'การค้านใช้รูปหรือวิดีโอเป็นหลักฐาน',
          ],
        },
        {
          id: 'obj-ghost',
          heading: 'ร่างสิงและการดึงคนเกิน',
          items: [
            'กรณีโอนอีกเครื่อง อัดจอเข้ากล้องได้ โดยตรวจจากย้อนติดสลิปและประวัติเฟซบุ๊ก',
            'กรณีดึงคนเกิน: คนโอนลงเองไม่หักไม่ปรับ; หากคนโอนไม่ได้ลง ต้องตั้งสปอนหรือแจ้งให้ทราบ หากไม่แจ้งให้หัก/ปรับตามกฎ (คนอื่นที่ไม่ได้ลงไม่มีผล ไม่หักไม่ปรับ)',
          ],
        },
        {
          id: 'obj-weird',
          heading: 'กรณีช็อตแปลก',
          items: [
            'กรณีช็อตแปลก ฝั่งแปลกต้องรีแชร์จอภายใน 30 นาทีหลังส่งลิงก์ Discord มิฉะนั้นปรับแพ้และค้านอื่นต่อไม่ได้',
            'หากคนไม่แปลกไม่เล่น ให้ถือว่ายอมรับว่าอีกฝั่งชนะและค้านเรื่องอื่นต่อได้',
            'ปิดจอขณะเล่นแล้วไม่แชร์ภายใน 2 นาทีหลังถูกตามจอจึงปรับ (ปิดจอตอนไม่ได้เล่นไม่ปรับ)',
            'หากทั้งสองฝั่งยินยอมไม่เล่น ให้หักคู่',
          ],
        },
      ],
      alerts: [
        'กฎที่ไม่ได้ระบุว่าปรับแพ้ ให้หักตามกฎกลาง 2 (เช่น แบนคอม, แบนร่างสิง, แบน iPad หรือกฎอื่น ๆ ที่ไม่ได้ระบุยอดหักไว้)',
      ],
    },
    {
      id: 'extra',
      pillLabel: 'กฎเช็กเพิ่มเติม',
      title: 'กฎเพิ่มเติมเกี่ยวกับการเช็ก',
      defaultOpen: false,
      sections: [
        {
          id: 'extra-download',
          heading: 'ประวัติดาวน์โหลด & Telegram/Gbox',
          items: [
            'ประวัติดาวน์โหลด: ไม่ปรับ รวมถึงรายการที่เกิน 24 ชั่วโมง เพราะไม่ได้อยู่ในเครื่องแล้ว',
            'Telegram / Gbox: พบคีย์แต่ไม่พบแอปไม่ปรับ; พบทั้งคีย์พร้อมติดตั้งและแอปในเครื่องจึงปรับ',
          ],
        },
        {
          id: 'extra-trade',
          heading: 'ประวัติซื้อขาย & คลิปบอร์ด',
          items: [
            'แอปซื้อโปร (ลิงก์ร้านโปร): พบคีย์ภายใน 24 ชั่วโมงให้ปรับ เกิน 24 ชั่วโมงไม่ปรับ',
            'ประวัติในแชท Telegram, Facebook หรือ Instagram (ที่ไม่ใช่แอปซื้อโปร): ไม่ปรับ',
            'พบคีย์ในคลิปบอร์ดไม่ปรับ แต่หากนำคีย์ไปรันในลิงก์แล้วใช้ได้ ให้ปรับ',
          ],
        },
        {
          id: 'extra-delete',
          heading: 'การลบระหว่างเช็ก',
          items: [
            'การลบระหว่างเช็ก: ลบแล้วปรับ เว้นแต่กู้คืนกลับมาเป็นข้อมูลเดิมได้',
            'เมลหรือไดรฟ์ที่ยังไม่ได้เปิดแล้วลบให้ปรับ ส่วนที่เปิดดูแล้วค่อยลบไม่ปรับ',
          ],
        },
        {
          id: 'extra-battery-deleted',
          heading: 'แอปที่ลบล่าสุดในแบตเตอรี่',
          items: [
            'แอปที่ลบล่าสุดในแบตเตอรี่: ต้องโหลดกลับภายใน 30 นาที หากเกินให้ปรับ เงื่อนไขนี้นับเฉพาะรายการไม่เกิน 24 ชั่วโมง',
            'หากโหลดกลับมาเป็นแอปโปร ให้ปรับ',
          ],
        },
        {
          id: 'extra-battery-spin',
          heading: 'แบตหมุน / ไม่มีข้อมูลในแบตเตอรี่',
          items: [
            'แบตหมุนหรือไม่มีข้อมูลในแบตเตอรี่: ต้องรีแชร์ให้มี “ฟฟ” ขึ้นภายใน 5 นาที หากไม่ขึ้นให้ปรับ ใช้เฉพาะกรณีแบตหมุน',
          ],
        },
      ],
      alerts: [],
    },
  ],
};
