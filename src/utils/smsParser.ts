import { TransactionType } from '../types';
import { parsePersianInputToNumber } from './formatters';

export interface ParsedSmsTransaction {
  id: string;
  type: TransactionType;
  title: string;
  category: string;
  amount: number; // Stored in Tomans
  date: string; // Persian date
  time?: string;
  trackingCode?: string;
  branch?: string;
  accountNumber?: string;
  destinationAccount?: string;
  description: string;
  rawText: string;
}

export function parseBankSmsText(
  smsText: string,
  globalNote: string = ''
): ParsedSmsTransaction[] {
  if (!smsText || !smsText.trim()) return [];

  // Split by bank name or blocks separated by empty lines or "بانک"
  const rawBlocks = smsText
    .split(/(?=بانک\s+)/gi)
    .flatMap((b) => b.split(/\n\s*\n/))
    .map((b) => b.trim())
    .filter((b) => b.length > 10);

  const parsedItems: ParsedSmsTransaction[] = [];

  for (let i = 0; i < rawBlocks.length; i++) {
    const block = rawBlocks[i];
    
    // Check if block contains amount
    if (!block.includes('مبلغ') && !block.match(/\d+[\d,]*\s*(ریال|تومان)/)) {
      continue;
    }

    // Extract Bank Name
    let bankName = 'بانک ملی ایران';
    if (block.includes('ملّی') || block.includes('ملی')) {
      bankName = 'بانک ملی ایران';
    } else if (block.includes('ملت')) {
      bankName = 'بانک ملت';
    } else if (block.includes('سامان')) {
      bankName = 'بانک سامان';
    } else if (block.includes('پاسارگاد')) {
      bankName = 'بانک پاسارگاد';
    } else if (block.includes('تجارت')) {
      bankName = 'بانک تجارت';
    } else if (block.includes('صادرات')) {
      bankName = 'بانک صادرات';
    } else if (block.includes('بلوبانک') || block.includes('بلو')) {
      bankName = 'بلو بانک';
    }

    // Extract Hashtag / Operation
    const hashtagMatch = block.match(/#([\w_آ-ی]+)/);
    let rawOp = hashtagMatch ? hashtagMatch[1].replace(/_/g, ' ') : '';
    
    // Determine type
    let type: TransactionType = 'expense';
    if (
      block.includes('واریز') ||
      block.includes('دریافت') ||
      block.includes('افزایش') ||
      (block.includes('مبلغ:') && block.includes('+'))
    ) {
      type = 'income';
    } else {
      type = 'expense';
    }

    // Extract Amount & Unit
    let amountTomans = 0;
    const amountLineMatch = block.match(/مبلغ:\s*([+–\-]?[\d,۰-۹]+)\s*(ریال|تومان)?/);
    if (amountLineMatch) {
      const rawAmtStr = amountLineMatch[1].replace(/[+–\-]/g, '');
      const rawNum = parsePersianInputToNumber(rawAmtStr);
      const unitStr = amountLineMatch[2] || (block.includes('ریال') ? 'ریال' : 'تومان');
      
      if (unitStr === 'ریال') {
        amountTomans = Math.round(rawNum / 10);
      } else {
        amountTomans = rawNum;
      }
    } else {
      // Fallback regex for numbers near currency keyword
      const genericAmtMatch = block.match(/([\d,۰-۹]{4,})\s*(ریال|تومان)/);
      if (genericAmtMatch) {
        const rawNum = parsePersianInputToNumber(genericAmtMatch[1]);
        if (genericAmtMatch[2] === 'ریال') {
          amountTomans = Math.round(rawNum / 10);
        } else {
          amountTomans = rawNum;
        }
      }
    }

    if (amountTomans <= 0) continue;

    // Extract Date and Time
    let date = '';
    let time = '';
    
    // Format e.g., ۱۰:۵۹ ۱۴۰۵/۰۵/۱۸ or ۱۴۰۵/۰۵/۱۸ ۱۰:۵۹
    const dateTimeMatch = block.match(/(?:زمان:\s*)?(?:(\d{2}:\d{2})\s+)?([۱-۹1-9]\d{3}\/\d{2}\/\d{2})(?:\s+(\d{2}:\d{2}))?/);
    if (dateTimeMatch) {
      date = dateTimeMatch[2];
      time = dateTimeMatch[1] || dateTimeMatch[3] || '';
    } else {
      const dateOnlyMatch = block.match(/([۱-۹1-9]\d{3}\/\d{2}\/\d{2})/);
      if (dateOnlyMatch) {
        date = dateOnlyMatch[1];
      } else {
        date = '۱۴۰۵/۰۵/۱۸';
      }
    }

    // Extract Account Number
    const accMatch = block.match(/شماره حساب:\s*#?([0-9۰-۹]+)/);
    const accountNumber = accMatch ? accMatch[1] : '';

    // Extract Branch
    const branchMatch = block.match(/شعبه:\s*([0-9۰-۹]+)/);
    const branch = branchMatch ? branchMatch[1] : '';

    // Extract Tracking Code
    const trackMatch = block.match(/شماره پیگیری:\_?\s*([A-Za-z0-9۰-۹]+)/);
    const trackingCode = trackMatch ? trackMatch[1] : '';

    // Extract Destination
    const destMatch = block.match(/مقصد تراکنش:\s*([0-9۰-۹]+)/);
    const destinationAccount = destMatch ? destMatch[1] : '';

    // Extract Descriptions line
    const descMatch = block.match(/توضیحات:\s*([^\n]+)/);
    let blockDesc = descMatch ? descMatch[1].trim() : '';

    // Category assignment
    let category = type === 'income' ? 'واریزی' : 'هزینه روزمره';
    if (rawOp.includes('کارمزد') || block.includes('کارمزد')) {
      category = 'کارمزد بانک';
    } else if (
      rawOp.includes('ساتنا') ||
      rawOp.includes('پایا') ||
      rawOp.includes('حواله') ||
      rawOp.includes('کارت به کارت') ||
      rawOp.includes('انتقال')
    ) {
      category = 'انتقالی';
    }

    // Title formulation
    let title = rawOp ? `${rawOp} - ${bankName}` : `${category} - ${bankName}`;
    if (rawOp.includes('کارمزد ساتنا')) title = 'کارمزد ساتنا - بانک ملی';
    else if (rawOp.includes('حواله ساتنا')) title = 'حواله ساتنا - بانک ملی';
    else if (rawOp.includes('پایا')) title = 'حواله پایا اینترنتی - بانک ملی';
    else if (rawOp.includes('کارمزد پایا')) title = 'کارمزد پایا - بانک ملی';

    // Append recipient/note to title if available
    if (globalNote) {
      const noteLabel = globalNote.replace(/انتقال به حساب|انتقال به|بابت/g, '').trim();
      if (noteLabel) {
        title = title.replace(' - بانک ملی', ` - ${noteLabel} (بانک ملی)`);
      }
    }

    // Construct detailed description string
    const descParts: string[] = [];
    if (branch) descParts.push(`شعبه: ${branch}`);
    if (trackingCode) descParts.push(`پیگیری: ${trackingCode}`);
    if (destinationAccount) descParts.push(`مقصد: ${destinationAccount}`);
    if (accountNumber) descParts.push(`حساب: ${accountNumber}`);
    if (blockDesc) descParts.push(`توضیحات: ${blockDesc}`);
    if (globalNote) descParts.push(globalNote);
    if (time) descParts.push(`زمان: ${time}`);

    const finalDescription = descParts.join(' | ');

    parsedItems.push({
      id: `sms-parsed-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      title,
      category,
      amount: amountTomans,
      date,
      time,
      trackingCode,
      branch,
      accountNumber,
      destinationAccount,
      description: finalDescription,
      rawText: block,
    });
  }

  return parsedItems;
}
