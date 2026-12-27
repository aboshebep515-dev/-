// Auto-synced directly from verified data/books-corpus/manifest.json — zero fabricated metadata
import { BookVolumeMeta } from '../types/heritage';

export interface VerifiedBookCorpusEntry {
  archiveItemId: string;
  volumesCount: number;
  pagesCount: number;
  hasTextCorpus: boolean;
  hasTextLayer: boolean;
  volumes: BookVolumeMeta[];
}

export const VERIFIED_BOOK_CORPUS_META: Record<string, VerifiedBookCorpusEntry> = {
  "book-01": {
    "archiveItemId": "20260314_20260314_1708",
    "volumesCount": 2,
    "pagesCount": 1001,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "corpusFileName": "book-01-v1",
        "archiveItemId": "20260314_20260314_1708",
        "pdfUrl": "https://archive.org/download/20260314_20260314_1708/%D8%A7%D9%84%D9%85%D9%84%D8%AE%D8%B5%20%D8%A7%D9%84%D9%81%D9%82%D9%87%D9%8A%D9%A1%20-%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "الملخص الفقهي١ - صالح الفوزان.pdf",
        "pdfSizeBytes": 7731128,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 396,
        "tocCount": 118,
        "compressedBytes": 279852,
        "sha256": "65210b5f02fffe09c4abf4f2766ae1b7cb817b5c6b359754f444d38ea7d4dedc"
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "corpusFileName": "book-01-v2",
        "archiveItemId": "20260314_20260314_1708",
        "pdfUrl": "https://archive.org/download/20260314_20260314_1708/%D8%A7%D9%84%D9%85%D9%84%D8%AE%D8%B5%20%D8%A7%D9%84%D9%81%D9%82%D9%87%D9%8A%D9%A2%20-%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "الملخص الفقهي٢ - صالح الفوزان.pdf",
        "pdfSizeBytes": 11077063,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 605,
        "tocCount": 141,
        "compressedBytes": 447814,
        "sha256": "d91bef07a10d658db7c7098b796bf88a0688bb35d1292b6a24ad3c54918a4252"
      }
    ]
  },
  "book-02": {
    "archiveItemId": "0305Pdf_201804",
    "volumesCount": 1,
    "pagesCount": 261,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-02",
        "archiveItemId": "0305Pdf_201804",
        "pdfUrl": "https://archive.org/download/0305Pdf_201804/0305%20-%20%D8%A7%D9%84%D8%A5%D8%B1%D8%B4%D8%A7%D8%AF%20%D8%A5%D9%84%D9%89%20%D8%B5%D8%AD%D9%8A%D8%AD%20%D8%A7%D9%84%D8%A7%D8%B9%D8%AA%D9%82%D8%A7%D8%AF%20%D9%88%D8%A7%D9%84%D8%B1%D8%AF%20%D8%B9%D9%84%D9%89%20%D8%A3%D9%87%D9%84%20%D8%A7%D9%84%D8%B4%D8%B1%D9%83%20%D9%88%D8%A7%D9%84%D8%A5%D9%84%D8%AD%D8%A7%D8%AF%20%D9%84%D9%84%D8%B4%D9%8A%D8%AE%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20-%20%D8%B7%20%D8%AC%20%D8%A7%D9%84%D8%A5%D9%85%D8%A7%D9%85%20%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%82%D8%B1%D8%A7%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%20%20%20%20pdf%20%20%20.pdf",
        "pdfName": "0305 - الإرشاد إلى صحيح الاعتقاد والرد على أهل الشرك والإلحاد للشيخ الفوزان - ط ج الإمام  كتاب اقرا اونلاين     pdf   .pdf",
        "pdfSizeBytes": 5622540,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 261,
        "tocCount": 2,
        "compressedBytes": 211480,
        "sha256": "293affaeb865ab402615a8fd38cff58d6a33407548551f2e28d873fb24434634"
      }
    ]
  },
  "book-03": {
    "archiveItemId": "1_20260214_20260214_2025",
    "volumesCount": 2,
    "pagesCount": 963,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "corpusFileName": "book-03-v1",
        "archiveItemId": "1_20260214_20260214_2025",
        "pdfUrl": "https://archive.org/download/1_20260214_20260214_2025/%D8%A7%D9%95%D8%B9%D8%A7%D9%86%D8%A9%20%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%81%D9%8A%D8%AF%20%D8%A8%D8%B4%D8%B1%D8%AD%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF%20-%20%D8%AC1.pdf",
        "pdfName": "إعانة المستفيد بشرح كتاب التوحيد - ج1.pdf",
        "pdfSizeBytes": 27456154,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 510,
        "tocCount": 51,
        "compressedBytes": 383101,
        "sha256": "71b81a6d0ff5e7ba2d250ad847634dc22486a165ce17653824adff359273b1f9"
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "corpusFileName": "book-03-v2",
        "archiveItemId": "1_20260214_20260214_2025",
        "pdfUrl": "https://archive.org/download/1_20260214_20260214_2025/%D8%A7%D9%95%D8%B9%D8%A7%D9%86%D8%A9%20%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%81%D9%8A%D8%AF%20%D8%A8%D8%B4%D8%B1%D8%AD%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF%20-%20%D8%AC2.pdf",
        "pdfName": "إعانة المستفيد بشرح كتاب التوحيد - ج2.pdf",
        "pdfSizeBytes": 25466955,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 453,
        "tocCount": 67,
        "compressedBytes": 326618,
        "sha256": "ce2d8567d604d3db71f034fd10b50b52bc3701167217f02b0ae03ae64c418ec9"
      }
    ]
  },
  "book-04": {
    "archiveItemId": "20260810_20260810_1715",
    "volumesCount": 1,
    "pagesCount": 216,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-04",
        "archiveItemId": "20260810_20260810_1715",
        "pdfUrl": "https://archive.org/download/20260810_20260810_1715/%D8%B9%D9%82%D9%8A%D8%AF%D8%A9%20%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF%20%D9%88%D8%A8%D9%8A%D8%A7%D9%86%20%D9%85%D8%A7%20%D9%8A%D8%B6%D8%A7%D8%AF%D9%87%D8%A7%20%D9%85%D9%86%20%D8%A7%D9%84%D8%B4%D8%B1%D9%83%20%D8%A7%D9%84%D8%A3%D9%83%D8%A8%D8%B1%20%D9%88%D8%A7%D9%84%D8%A3%D8%B5%D8%BA%D8%B1%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%D9%85%D9%83%D8%AA%D8%A8%D8%A9%20%D8%A7%D9%84%D8%A5%D9%85%D8%A7%D9%85%20%D8%A7%D9%84%D8%B0%D9%87%D8%A8%D9%8A.pdf",
        "pdfName": "عقيدة التوحيد وبيان ما يضادها من الشرك الأكبر والأصغر لصالح الفوزان مكتبة الإمام الذهبي.pdf",
        "pdfSizeBytes": 21706174,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 216,
        "tocCount": 0,
        "compressedBytes": 116005,
        "sha256": "73a0c885ba691109d16a4792949099ad6104d8960383bad42dd020d8408ce301"
      }
    ]
  },
  "book-05": {
    "archiveItemId": "20260804_20260804_1043",
    "volumesCount": 1,
    "pagesCount": 342,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-05",
        "archiveItemId": "20260804_20260804_1043",
        "pdfUrl": "https://archive.org/download/20260804_20260804_1043/%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D8%B9%D9%82%D9%8A%D8%AF%D8%A9%20%D8%A7%D9%84%D9%88%D8%A7%D8%B3%D8%B7%D9%8A%D8%A9%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح العقيدة الواسطية صالح الفوزان.pdf",
        "pdfSizeBytes": 15567015,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 342,
        "tocCount": 1,
        "compressedBytes": 201983,
        "sha256": "67dbb94bd441bc42542801c9b0dc736c1e59c8720db26d296f3a3f20e7f23b93"
      }
    ]
  },
  "book-06": {
    "archiveItemId": "20260804_20260804_1052",
    "volumesCount": 1,
    "pagesCount": 355,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-06",
        "archiveItemId": "20260804_20260804_1052",
        "pdfUrl": "https://archive.org/download/20260804_20260804_1052/%D8%A7%D9%84%D8%AA%D8%B9%D9%84%D9%8A%D9%82%D8%A7%D8%AA%20%D8%A7%D9%84%D9%85%D8%AE%D8%AA%D8%B5%D8%B1%D8%A9%20%D8%B9%D9%84%D9%89%20%D9%85%D8%AA%D9%86%20%D8%A7%D9%84%D8%B9%D9%82%D9%8A%D8%AF%D8%A9%20%D8%A7%D9%84%D8%B7%D8%AD%D8%A7%D9%88%D9%8A%D8%A9%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "التعليقات المختصرة على متن العقيدة الطحاوية لصالح الفوزان.pdf",
        "pdfSizeBytes": 15808084,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 355,
        "tocCount": 0,
        "compressedBytes": 220082,
        "sha256": "591efcba134141b0fa78ee59de8bb9f7ebe64295b3b2b315b703528127d9c362"
      }
    ]
  },
  "book-07": {
    "archiveItemId": "20261110_20261110_0758",
    "volumesCount": 1,
    "pagesCount": 367,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-07",
        "archiveItemId": "20261110_20261110_0758",
        "pdfUrl": "https://archive.org/download/20261110_20261110_0758/%D8%B4%D8%B1%D8%AD%20%D8%AB%D9%84%D8%A7%D8%AB%D8%A9%20%D8%A7%D9%84%D8%A3%D8%B5%D9%88%D9%84%20%D9%88%D9%8A%D9%84%D9%8A%D9%87%20%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D9%82%D9%88%D8%A7%D8%B9%D8%AF%20%D8%A7%D9%84%D8%A3%D8%B1%D8%A8%D8%B9%20%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح ثلاثة الأصول ويليه شرح القواعد الأربع للفوزان.pdf",
        "pdfSizeBytes": 17052172,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 367,
        "tocCount": 4,
        "compressedBytes": 239628,
        "sha256": "be0b41476da758e289dc69ee41ebd279dc23347cf9c78b762751fb54fd686bcc"
      }
    ]
  },
  "book-08": {
    "archiveItemId": "20260810_20260810_1723",
    "volumesCount": 1,
    "pagesCount": 160,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-08",
        "archiveItemId": "20260810_20260810_1723",
        "pdfUrl": "https://archive.org/download/20260810_20260810_1723/%D8%B4%D8%B1%D8%AD%20%D9%83%D8%B4%D9%81%20%D8%A7%D9%84%D8%B4%D8%A8%D9%87%D8%A7%D8%AA%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح كشف الشبهات لصالح الفوزان.pdf",
        "pdfSizeBytes": 17053517,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 160,
        "tocCount": 1,
        "compressedBytes": 109960,
        "sha256": "f43e84bacb078a985a3ddec4a5379e0125fdcd3ea57a743d1bb1884164014e7d"
      }
    ]
  },
  "book-09": {
    "archiveItemId": "nwaqed_219",
    "volumesCount": 1,
    "pagesCount": 207,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-09",
        "archiveItemId": "nwaqed_219",
        "pdfUrl": "https://archive.org/download/nwaqed_219/pdf.pdf",
        "pdfName": "pdf.pdf",
        "pdfSizeBytes": 7127657,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 207,
        "tocCount": 11,
        "compressedBytes": 121512,
        "sha256": "bab1ee57f74e7aa8ba17b195e86497b62239358599183f1d7b46b32abb4194cd"
      }
    ]
  },
  "book-10": {
    "archiveItemId": "rfde3",
    "volumesCount": 1,
    "pagesCount": 34,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-10",
        "archiveItemId": "rfde3",
        "pdfUrl": "https://archive.org/download/rfde3/rfde3.pdf",
        "pdfName": "rfde3.pdf",
        "pdfSizeBytes": 904753,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 34,
        "tocCount": 0,
        "compressedBytes": 21958,
        "sha256": "25fb25ced57bc791343a245e8a0bc83838a865cfd40f6a3999d92ea65f6dec81"
      }
    ]
  },
  "book-11": {
    "archiveItemId": "alfirdwsiy2018_gmail_1981",
    "volumesCount": 1,
    "pagesCount": 1494,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-11",
        "archiveItemId": "alfirdwsiy2018_gmail_1981",
        "pdfUrl": "https://archive.org/download/alfirdwsiy2018_gmail_1981/%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86-%D8%A7%D9%84%D9%85%D9%86%D8%AA%D9%82%D9%89%20%D9%85%D9%86%20%D9%81%D8%AA%D8%A7%D9%88%D9%89%20%D9%81%D8%B6%D9%8A%D9%84%D8%A9%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A8%D9%86%20%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%D8%A8%D9%86%20%D8%B9%D8%A8%D8%AF%20%D8%A7%D9%84%D9%84%D9%87%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%20%D9%83%D8%AA%D8%A7%D8%A8%20%20%20%D8%A7%D9%82%D8%B1%D8%A7%20%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%201981.pdf",
        "pdfName": "صالح الفوزان-المنتقى من فتاوى فضيلة الشيخ صالح بن فوزان بن عبد الله الفوزان  كتاب   اقرا  اونلاين  1981.pdf",
        "pdfSizeBytes": 8793064,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "pdf_text",
        "pagesCount": 1494,
        "tocCount": 21,
        "compressedBytes": 1020438,
        "sha256": "db75c13187b8600b4e56b659e2c6c4ce2440e8c1fd6bd8715ed9007375417867"
      }
    ]
  },
  "book-12": {
    "archiveItemId": "AlMaram-AlFawzan",
    "volumesCount": 7,
    "pagesCount": 2928,
    "hasTextCorpus": false,
    "hasTextLayer": false,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "archiveItemId": "AlMaram-AlFawzan",
        "pdfUrl": "https://archive.org/download/AlMaram-AlFawzan/AlMaramAlFawzan.zip/%D8%AA%D8%B3%D9%87%D9%8A%D9%84%20%D8%A7%D9%84%D8%A5%D9%84%D9%85%D8%A7%D9%85%20%D8%A8%D9%81%D9%82%D9%87%20%D8%A7%D9%84%D8%A3%D8%AD%D8%A7%D8%AF%D9%8A%D8%AB%20%D9%85%D9%86%20%D8%A8%D9%84%D9%88%D8%BA%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85%20%D8%8C%20%D8%AF.%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%2Film01.pdf",
        "pdfName": "ilm01.pdf",
        "pdfSizeBytes": 6815789,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 351,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "archiveItemId": "AlMaram-AlFawzan",
        "pdfUrl": "https://archive.org/download/AlMaram-AlFawzan/AlMaramAlFawzan.zip/%D8%AA%D8%B3%D9%87%D9%8A%D9%84%20%D8%A7%D9%84%D8%A5%D9%84%D9%85%D8%A7%D9%85%20%D8%A8%D9%81%D9%82%D9%87%20%D8%A7%D9%84%D8%A3%D8%AD%D8%A7%D8%AF%D9%8A%D8%AB%20%D9%85%D9%86%20%D8%A8%D9%84%D9%88%D8%BA%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85%20%D8%8C%20%D8%AF.%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%2Film02.pdf",
        "pdfName": "ilm02.pdf",
        "pdfSizeBytes": 11229669,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 660,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 3,
        "title": "المجلد الثالث",
        "archiveItemId": "AlMaram-AlFawzan",
        "pdfUrl": "https://archive.org/download/AlMaram-AlFawzan/AlMaramAlFawzan.zip/%D8%AA%D8%B3%D9%87%D9%8A%D9%84%20%D8%A7%D9%84%D8%A5%D9%84%D9%85%D8%A7%D9%85%20%D8%A8%D9%81%D9%82%D9%87%20%D8%A7%D9%84%D8%A3%D8%AD%D8%A7%D8%AF%D9%8A%D8%AB%20%D9%85%D9%86%20%D8%A8%D9%84%D9%88%D8%BA%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85%20%D8%8C%20%D8%AF.%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%2Film03.pdf",
        "pdfName": "ilm03.pdf",
        "pdfSizeBytes": 8222186,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 425,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 4,
        "title": "المجلد الرابع",
        "archiveItemId": "AlMaram-AlFawzan",
        "pdfUrl": "https://archive.org/download/AlMaram-AlFawzan/AlMaramAlFawzan.zip/%D8%AA%D8%B3%D9%87%D9%8A%D9%84%20%D8%A7%D9%84%D8%A5%D9%84%D9%85%D8%A7%D9%85%20%D8%A8%D9%81%D9%82%D9%87%20%D8%A7%D9%84%D8%A3%D8%AD%D8%A7%D8%AF%D9%8A%D8%AB%20%D9%85%D9%86%20%D8%A8%D9%84%D9%88%D8%BA%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85%20%D8%8C%20%D8%AF.%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%2Film04.pdf",
        "pdfName": "ilm04.pdf",
        "pdfSizeBytes": 8553135,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 448,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 5,
        "title": "المجلد الخامس",
        "archiveItemId": "AlMaram-AlFawzan",
        "pdfUrl": "https://archive.org/download/AlMaram-AlFawzan/AlMaramAlFawzan.zip/%D8%AA%D8%B3%D9%87%D9%8A%D9%84%20%D8%A7%D9%84%D8%A5%D9%84%D9%85%D8%A7%D9%85%20%D8%A8%D9%81%D9%82%D9%87%20%D8%A7%D9%84%D8%A3%D8%AD%D8%A7%D8%AF%D9%8A%D8%AB%20%D9%85%D9%86%20%D8%A8%D9%84%D9%88%D8%BA%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85%20%D8%8C%20%D8%AF.%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%2Film05.pdf",
        "pdfName": "ilm05.pdf",
        "pdfSizeBytes": 8510699,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 424,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 6,
        "title": "المجلد السادس",
        "archiveItemId": "AlMaram-AlFawzan",
        "pdfUrl": "https://archive.org/download/AlMaram-AlFawzan/AlMaramAlFawzan.zip/%D8%AA%D8%B3%D9%87%D9%8A%D9%84%20%D8%A7%D9%84%D8%A5%D9%84%D9%85%D8%A7%D9%85%20%D8%A8%D9%81%D9%82%D9%87%20%D8%A7%D9%84%D8%A3%D8%AD%D8%A7%D8%AF%D9%8A%D8%AB%20%D9%85%D9%86%20%D8%A8%D9%84%D9%88%D8%BA%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85%20%D8%8C%20%D8%AF.%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%2Film06.pdf",
        "pdfName": "ilm06.pdf",
        "pdfSizeBytes": 6935300,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 368,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 7,
        "title": "المجلد السابع",
        "archiveItemId": "AlMaram-AlFawzan",
        "pdfUrl": "https://archive.org/download/AlMaram-AlFawzan/AlMaramAlFawzan.zip/%D8%AA%D8%B3%D9%87%D9%8A%D9%84%20%D8%A7%D9%84%D8%A5%D9%84%D9%85%D8%A7%D9%85%20%D8%A8%D9%81%D9%82%D9%87%20%D8%A7%D9%84%D8%A3%D8%AD%D8%A7%D8%AF%D9%8A%D8%AB%20%D9%85%D9%86%20%D8%A8%D9%84%D9%88%D8%BA%20%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85%20%D8%8C%20%D8%AF.%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%2Film07.pdf",
        "pdfName": "ilm07.pdf",
        "pdfSizeBytes": 3324236,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 252,
        "tocCount": 0,
        "compressedBytes": 0
      }
    ]
  },
  "book-13": {
    "archiveItemId": "20260806_20260806_1905",
    "volumesCount": 1,
    "pagesCount": 662,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-13",
        "archiveItemId": "20260806_20260806_1905",
        "pdfUrl": "https://archive.org/download/20260806_20260806_1905/%D8%A5%D8%AA%D8%AD%D8%A7%D9%81%20%D8%A7%D9%84%D9%82%D8%A7%D8%B1%D9%8A%20%D8%A8%D8%A7%D9%84%D8%AA%D8%B9%D9%84%D9%8A%D9%82%D8%A7%D8%AA%20%D8%B9%D9%84%D9%89%20%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D8%B3%D9%86%D8%A9%20%D9%84%D9%84%D8%A5%D9%85%D8%A7%D9%85%20%D8%A7%D9%84%D8%A8%D8%B1%D8%A8%D9%87%D8%A7%D8%B1%D9%8A%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "إتحاف القاري بالتعليقات على شرح السنة للإمام البربهاري لصالح الفوزان.pdf",
        "pdfSizeBytes": 26939874,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 662,
        "tocCount": 0,
        "compressedBytes": 430670,
        "sha256": "f4020c86a3af3c0ebefd60134b18564e8200c6cef64514b3c6647f8c1bd80891"
      }
    ]
  },
  "book-14": {
    "archiveItemId": "rudi_423",
    "volumesCount": 1,
    "pagesCount": 304,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-14",
        "archiveItemId": "rudi_423",
        "pdfUrl": "https://archive.org/download/rudi_423/%D8%A7%D9%84%D8%A3%D8%AC%D9%88%D8%A8%D8%A9%20%D8%A7%D9%84%D9%85%D9%81%D9%8A%D8%AF%D8%A9%20%D8%B9%D9%86%20%D8%A3%D8%B3%D8%A6%D9%84%D8%A9%20%D8%A7%D9%84%D9%85%D9%86%D8%A7%D9%87%D8%AC%20%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9.pdf",
        "pdfName": "الأجوبة المفيدة عن أسئلة المناهج الجديدة.pdf",
        "pdfSizeBytes": 7896780,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 304,
        "tocCount": 0,
        "compressedBytes": 192290,
        "sha256": "4a03ecaef2a08883d5888aa978031aa909b14f70d116a583f64e7658ef1fcf66"
      }
    ]
  },
  "book-15": {
    "archiveItemId": "alfirdwsiy2018_gmail_1978_201809",
    "volumesCount": 1,
    "pagesCount": 1034,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-15",
        "archiveItemId": "alfirdwsiy2018_gmail_1978_201809",
        "pdfUrl": "https://archive.org/download/alfirdwsiy2018_gmail_1978_201809/%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86-%D8%A7%D9%84%D8%A8%D9%8A%D8%A7%D9%86%20%D9%84%D8%A3%D8%AE%D8%B7%D8%A7%D8%A1%20%D8%A8%D8%B9%D8%B6%20%D8%A7%D9%84%D9%83%D8%AA%D8%A7%D8%A8%20-%20%D8%AF.%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A8%D9%86%20%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%D8%A8%D9%86%20%D8%B9%D8%A8%D8%AF%20%D8%A7%D9%84%D9%84%D9%87%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%20%D9%83%D8%AA%D8%A7%D8%A8%20%20%20%D8%A7%D9%82%D8%B1%D8%A7%20%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%201978.pdf",
        "pdfName": "صالح الفوزان-البيان لأخطاء بعض الكتاب - د. صالح بن فوزان بن عبد الله الفوزان  كتاب   اقرا  اونلاين  1978.pdf",
        "pdfSizeBytes": 20651701,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 1034,
        "tocCount": 0,
        "compressedBytes": 740781,
        "sha256": "1fd87e9d55e0501d86596f6edf73552c4004671e878d62c6383519c065e294d9"
      }
    ]
  },
  "book-16": {
    "archiveItemId": "sfawzan_pdf_1",
    "volumesCount": 4,
    "pagesCount": 1606,
    "hasTextCorpus": false,
    "hasTextLayer": false,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "archiveItemId": "sfawzan_pdf_1",
        "pdfUrl": "https://archive.org/download/sfawzan_pdf_1/sfawzan_pdf_1.zip/sfawzan_pdf_1%2F%D0%AF%D1%89%D0%B6%D1%81%D0%B0%20%D0%AF%D1%89%D1%8A%D1%8B%D0%B0%D0%B9%D1%8F%D0%B1%20%D1%85%D1%8F%20%D0%AF%D1%89%D1%8A%D1%8B%D0%AF%D0%BB%D0%B0%D0%AF%D0%B2%20%D0%AF%D1%89%D1%83%D0%BD%D0%B9%D1%8F%D0%B1%2F01_59629.pdf",
        "pdfName": "01_59629.pdf",
        "pdfSizeBytes": 7185401,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 383,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "archiveItemId": "sfawzan_pdf_1",
        "pdfUrl": "https://archive.org/download/sfawzan_pdf_1/sfawzan_pdf_1.zip/sfawzan_pdf_1%2F%D0%AF%D1%89%D0%B6%D1%81%D0%B0%20%D0%AF%D1%89%D1%8A%D1%8B%D0%B0%D0%B9%D1%8F%D0%B1%20%D1%85%D1%8F%20%D0%AF%D1%89%D1%8A%D1%8B%D0%AF%D0%BB%D0%B0%D0%AF%D0%B2%20%D0%AF%D1%89%D1%83%D0%BD%D0%B9%D1%8F%D0%B1%2F02_59630.pdf",
        "pdfName": "02_59630.pdf",
        "pdfSizeBytes": 7506965,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 424,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 3,
        "title": "المجلد الثالث",
        "archiveItemId": "sfawzan_pdf_1",
        "pdfUrl": "https://archive.org/download/sfawzan_pdf_1/sfawzan_pdf_1.zip/sfawzan_pdf_1%2F%D0%AF%D1%89%D0%B6%D1%81%D0%B0%20%D0%AF%D1%89%D1%8A%D1%8B%D0%B0%D0%B9%D1%8F%D0%B1%20%D1%85%D1%8F%20%D0%AF%D1%89%D1%8A%D1%8B%D0%AF%D0%BB%D0%B0%D0%AF%D0%B2%20%D0%AF%D1%89%D1%83%D0%BD%D0%B9%D1%8F%D0%B1%2F03_59631.pdf",
        "pdfName": "03_59631.pdf",
        "pdfSizeBytes": 7179623,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 400,
        "tocCount": 0,
        "compressedBytes": 0
      },
      {
        "volumeNumber": 4,
        "title": "المجلد الرابع",
        "archiveItemId": "sfawzan_pdf_1",
        "pdfUrl": "https://archive.org/download/sfawzan_pdf_1/sfawzan_pdf_1.zip/sfawzan_pdf_1%2F%D0%AF%D1%89%D0%B6%D1%81%D0%B0%20%D0%AF%D1%89%D1%8A%D1%8B%D0%B0%D0%B9%D1%8F%D0%B1%20%D1%85%D1%8F%20%D0%AF%D1%89%D1%8A%D1%8B%D0%AF%D0%BB%D0%B0%D0%AF%D0%B2%20%D0%AF%D1%89%D1%83%D0%BD%D0%B9%D1%8F%D0%B1%2F04_59632.pdf",
        "pdfName": "04_59632.pdf",
        "pdfSizeBytes": 7529386,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 399,
        "tocCount": 0,
        "compressedBytes": 0
      }
    ]
  },
  "book-17": {
    "archiveItemId": "20260811_20260811_0658",
    "volumesCount": 1,
    "pagesCount": 407,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-17",
        "archiveItemId": "20260811_20260811_0658",
        "pdfUrl": "https://archive.org/download/20260811_20260811_0658/%D8%B4%D8%B1%D8%AD%20%D9%84%D9%85%D8%B9%D8%A9%20%D8%A7%D9%84%D8%A7%D8%B9%D8%AA%D9%82%D8%A7%D8%AF%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح لمعة الاعتقاد لصالح الفوزان.pdf",
        "pdfSizeBytes": 25157659,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 407,
        "tocCount": 2,
        "compressedBytes": 274654,
        "sha256": "911d9665363a3e4789998ff87785a3bae2d7925c369a6f2a7bd633f35791eb69"
      }
    ]
  },
  "book-18": {
    "archiveItemId": "19517",
    "volumesCount": 1,
    "pagesCount": 128,
    "hasTextCorpus": false,
    "hasTextLayer": false,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "archiveItemId": "19517",
        "pdfUrl": "https://archive.org/download/19517/%D8%AA%D9%86%D8%A8%D9%8A%D9%87%D8%A7%D8%AA%20%D9%87%D8%A7%D9%85%D8%A9%20%D8%B9%D9%84%D9%89%20%D8%A3%D8%AD%D9%83%D8%A7%D9%85%20%D8%AA%D8%AE%D8%AA%D8%B5%20%D8%A8%D8%A7%D9%84%D9%85%D8%A4%D9%85%D9%86%D8%A7%D8%AA%20-%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20-%20%D8%B7%20%D8%A7%D9%84%D9%88%D8%B2%D8%A7%D8%B1%D8%A9%20%D8%B719%20%20%20%20%D9%83%D8%AA%D8%A7%D8%A8%20%20%D8%A8%D9%89%20%D8%AF%D9%89%20%D8%A5%D9%81%20%20%D9%81%D9%8A%20%D9%85%D9%84%D9%81%20%D9%85%D8%B6%D8%BA%D9%88%D8%B7%20%20%20517.zip/%D8%AA%D9%86%D8%A8%D9%8A%D9%87%D8%A7%D8%AA%20%D9%87%D8%A7%D9%85%D8%A9%20%D8%B9%D9%84%D9%89%20%D8%A3%D8%AD%D9%83%D8%A7%D9%85%20%D8%AA%D8%AE%D8%AA%D8%B5%20%D8%A8%D8%A7%D9%84%D9%85%D8%A4%D9%85%D9%86%D8%A7%D8%AA%20-%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20-%20%D8%B7%20%D8%A7%D9%84%D9%88%D8%B2%D8%A7%D8%B1%D8%A9%20%D8%B719%2F103322.pdf",
        "pdfName": "103322.pdf",
        "pdfSizeBytes": 1377755,
        "hasTextCorpus": false,
        "hasTextLayer": false,
        "pagesCount": 128,
        "tocCount": 0,
        "compressedBytes": 0
      }
    ]
  },
  "book-19": {
    "archiveItemId": "FawzanMajalisRamadan",
    "volumesCount": 1,
    "pagesCount": 246,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-19",
        "archiveItemId": "FawzanMajalisRamadan",
        "pdfUrl": "https://archive.org/download/FawzanMajalisRamadan/Al-Fawzan-Majalis-Shahr-Ramadan-Al-Mubarak.pdf",
        "pdfName": "Al-Fawzan-Majalis-Shahr-Ramadan-Al-Mubarak.pdf",
        "pdfSizeBytes": 9343395,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 246,
        "tocCount": 33,
        "compressedBytes": 162103,
        "sha256": "6585c79f3e79cdab003d7c7b04e398ed2cd0068b0ff38c6eb514f40e241795d8"
      }
    ]
  },
  "book-20": {
    "archiveItemId": "20240503_20240503_0817",
    "volumesCount": 1,
    "pagesCount": 929,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-20",
        "archiveItemId": "20240503_20240503_0817",
        "pdfUrl": "https://archive.org/download/20240503_20240503_0817/%D8%A5%D8%AA%D8%AD%D8%A7%D9%81%20%D8%A7%D9%84%D8%B7%D9%84%D8%A7%D8%A8%20%D8%A8%D8%B4%D8%B1%D8%AD%20%D9%85%D9%86%D8%B8%D9%88%D9%85%D8%A9%20%D8%A7%D9%84%D8%A2%D8%AF%D8%A7%D8%A8%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%D9%85%D9%81%D9%87%D8%B1%D8%B3.pdf",
        "pdfName": "إتحاف الطلاب بشرح منظومة الآداب الشيخ صالح الفوزان مفهرس.pdf",
        "pdfSizeBytes": 14025099,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 929,
        "tocCount": 0,
        "compressedBytes": 404232,
        "sha256": "bd9b8368d9c1f3299835284477e09d738ff1be80059313d6b881c3a0e8cce54e"
      }
    ]
  },
  "book-21": {
    "archiveItemId": "20251003_20251003_0845",
    "volumesCount": 1,
    "pagesCount": 289,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-21",
        "archiveItemId": "20251003_20251003_0845",
        "pdfUrl": "https://archive.org/download/20251003_20251003_0845/%D8%A7%D9%84%D8%AA%D8%AD%D9%82%D9%8A%D9%82%D8%A7%D8%AA%20%D8%A7%D9%84%D9%85%D8%B1%D8%B6%D9%8A%D8%A9%20%D9%81%D9%8A%20%D8%A7%D9%84%D9%85%D8%A8%D8%A7%D8%AD%D8%AB%20%D8%A7%D9%84%D9%81%D8%B1%D8%B6%D9%8A%D8%A9.pdf",
        "pdfName": "التحقيقات المرضية في المباحث الفرضية.pdf",
        "pdfSizeBytes": 7330700,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 289,
        "tocCount": 17,
        "compressedBytes": 143011,
        "sha256": "8df11d68d8837e043093f45faf156ee813205dcd3727b266918e482567595dd0"
      }
    ]
  },
  "book-22": {
    "archiveItemId": "Pdf0745",
    "volumesCount": 1,
    "pagesCount": 247,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-22",
        "archiveItemId": "Pdf0745",
        "pdfUrl": "https://archive.org/download/Pdf0745/%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%82%D8%B1%D8%A7%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%20%20%20pdf%20%200745%20-%20%D8%A7%D9%84%D8%A3%D8%B7%D8%B9%D9%85%D8%A9%20%D9%88%D8%A3%D8%AD%D9%83%D8%A7%D9%85%20%D8%A7%D9%84%D8%B5%D9%8A%D8%AF%20%D9%88%D8%A7%D9%84%D8%B0%D8%A8%D8%A7%D8%A6%D8%AD%20-%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20-%20%D8%B7%20%D8%A7%D9%84%D9%85%D8%B9%D8%A7%D8%B1%D9%81.pdf",
        "pdfName": "كتاب اقرا اونلاين    pdf  0745 - الأطعمة وأحكام الصيد والذبائح - الفوزان - ط المعارف.pdf",
        "pdfSizeBytes": 6173761,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 247,
        "tocCount": 0,
        "compressedBytes": 148728,
        "sha256": "c12414f2c98fae01ca16bd526f6db333edb4f97167ce21199117d926ad20901a"
      }
    ]
  },
  "book-23": {
    "archiveItemId": "20260217_20260217_2101",
    "volumesCount": 1,
    "pagesCount": 1122,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-23",
        "archiveItemId": "20260217_20260217_2101",
        "pdfUrl": "https://archive.org/download/20260217_20260217_2101/%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D9%81%D8%AA%D9%88%D9%89%20%D8%A7%D9%84%D8%AD%D9%85%D9%88%D9%8A%D8%A9%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح الفتوى الحموية لصالح الفوزان.pdf",
        "pdfSizeBytes": 43672268,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 1122,
        "tocCount": 1,
        "compressedBytes": 847686,
        "sha256": "8e6625503ba50a381ceccf217a25fe3899dfd497c6af287817d963eec8d7a645"
      }
    ]
  },
  "book-24": {
    "archiveItemId": "20260226_20260226_1227",
    "volumesCount": 1,
    "pagesCount": 232,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-24",
        "archiveItemId": "20260226_20260226_1227",
        "pdfUrl": "https://archive.org/download/20260226_20260226_1227/%D8%B4%D8%B1%D8%AD%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D8%A5%D9%8A%D9%85%D8%A7%D9%86%20%D9%85%D9%86%20%D8%B5%D8%AD%D9%8A%D8%AD%20%D8%A7%D9%84%D8%A8%D8%AE%D8%A7%D8%B1%D9%8A%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح كتاب الإيمان من صحيح البخاري لصالح الفوزان.pdf",
        "pdfSizeBytes": 6447506,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 232,
        "tocCount": 5,
        "compressedBytes": 146069,
        "sha256": "fb41749546117504aad51702916d58937442f7a694a56af0bbfd9e33017a58d1"
      }
    ]
  },
  "book-25": {
    "archiveItemId": "20230527_20230527_0440",
    "volumesCount": 2,
    "pagesCount": 1415,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "corpusFileName": "book-25-v1",
        "archiveItemId": "20230527_20230527_0440",
        "pdfUrl": "https://archive.org/download/20230527_20230527_0440/%D8%B4%D8%B1%D8%AD%20%D8%B9%D9%85%D8%AF%D8%A9%20%D8%A7%D9%84%D9%81%D9%82%D9%87%D9%A1%20-%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح عمدة الفقه١ - الفوزان.pdf",
        "pdfSizeBytes": 11543829,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 672,
        "tocCount": 22,
        "compressedBytes": 410626,
        "sha256": "fc3113ac3507d41ecddf16dc1f694be1d81b4f62e73341975418f57e52d8f3da"
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "corpusFileName": "book-25-v2",
        "archiveItemId": "20230527_20230527_0440",
        "pdfUrl": "https://archive.org/download/20230527_20230527_0440/%D8%B4%D8%B1%D8%AD%20%D8%B9%D9%85%D8%AF%D8%A9%20%D8%A7%D9%84%D9%81%D9%82%D9%87%D9%A2%20-%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح عمدة الفقه٢ - الفوزان.pdf",
        "pdfSizeBytes": 11376148,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 743,
        "tocCount": 64,
        "compressedBytes": 424790,
        "sha256": "25322254e7c1f71f4df07bcfa15e7d647310fb6857ea9d07840b781ae53f5e34"
      }
    ]
  },
  "book-26": {
    "archiveItemId": "1_20261110_20261110_0821",
    "volumesCount": 2,
    "pagesCount": 1626,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "corpusFileName": "book-26-v1",
        "archiveItemId": "1_20261110_20261110_0821",
        "pdfUrl": "https://archive.org/download/1_20261110_20261110_0821/%D8%AA%D8%B9%D9%84%D9%8A%D9%82%D8%A7%D8%AA%20%D8%B9%D9%84%D9%89%20%D8%A7%D9%84%D9%83%D8%A7%D9%81%D9%8A%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D9%81%D9%8A%D8%A9%20%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%201.pdf",
        "pdfName": "تعليقات على الكافية الشافية للفوزان 1.pdf",
        "pdfSizeBytes": 31741750,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 823,
        "tocCount": 2,
        "compressedBytes": 586327,
        "sha256": "784e13a21ce83d8696e2498fb33020ff00f49238a9149a2c49d11bae6416e7aa"
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "corpusFileName": "book-26-v2",
        "archiveItemId": "1_20261110_20261110_0821",
        "pdfUrl": "https://archive.org/download/1_20261110_20261110_0821/%D8%AA%D8%B9%D9%84%D9%8A%D9%82%D8%A7%D8%AA%20%D8%B9%D9%84%D9%89%20%D8%A7%D9%84%D9%83%D8%A7%D9%81%D9%8A%D8%A9%20%D8%A7%D9%84%D8%B4%D8%A7%D9%81%D9%8A%D8%A9%20%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%202.pdf",
        "pdfName": "تعليقات على الكافية الشافية للفوزان 2.pdf",
        "pdfSizeBytes": 30393695,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 803,
        "tocCount": 8,
        "compressedBytes": 552890,
        "sha256": "61ef649d1af4fe71cfd09a3e575df5b02b323cc53fc096b878854ad180a7cdeb"
      }
    ]
  },
  "book-27": {
    "archiveItemId": "3_20260223_20260223_2001",
    "volumesCount": 3,
    "pagesCount": 1866,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "corpusFileName": "book-27-v1",
        "archiveItemId": "3_20260223_20260223_2001",
        "pdfUrl": "https://archive.org/download/3_20260223_20260223_2001/%D8%A7%D9%84%D8%A5%D9%85%D8%AF%D8%A7%D8%AF%20%D8%A8%D8%AA%D9%8A%D8%B3%D9%8A%D8%B1%20%D8%B4%D8%B1%D8%AD%20%D8%B9%D9%84%D9%89%20%D8%B2%D8%A7%D8%AF%20%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%82%D9%86%D8%B9%20-%20%D8%AC1.pdf",
        "pdfName": "الإمداد بتيسير شرح على زاد المستقنع - ج1.pdf",
        "pdfSizeBytes": 15522981,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 561,
        "tocCount": 8,
        "compressedBytes": 280719,
        "sha256": "623f8d8181e1fd523524d2a90558bca8c39c6c480b51ac68fbe0bb68f2087e3e"
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "corpusFileName": "book-27-v2",
        "archiveItemId": "3_20260223_20260223_2001",
        "pdfUrl": "https://archive.org/download/3_20260223_20260223_2001/%D8%A7%D9%84%D8%A5%D9%85%D8%AF%D8%A7%D8%AF%20%D8%A8%D8%AA%D9%8A%D8%B3%D9%8A%D8%B1%20%D8%B4%D8%B1%D8%AD%20%D8%B9%D9%84%D9%89%20%D8%B2%D8%A7%D8%AF%20%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%82%D9%86%D8%B9%20-%20%D8%AC2.pdf",
        "pdfName": "الإمداد بتيسير شرح على زاد المستقنع - ج2.pdf",
        "pdfSizeBytes": 17397258,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 654,
        "tocCount": 16,
        "compressedBytes": 309386,
        "sha256": "76cf944dbdb3967cf7d5f75207322f0ad9bcc4dec590f1a4903206cfa12d6504"
      },
      {
        "volumeNumber": 3,
        "title": "المجلد الثالث",
        "corpusFileName": "book-27-v3",
        "archiveItemId": "3_20260223_20260223_2001",
        "pdfUrl": "https://archive.org/download/3_20260223_20260223_2001/%D8%A7%D9%84%D8%A5%D9%85%D8%AF%D8%A7%D8%AF%20%D8%A8%D8%AA%D9%8A%D8%B3%D9%8A%D8%B1%20%D8%B4%D8%B1%D8%AD%20%D8%B9%D9%84%D9%89%20%D8%B2%D8%A7%D8%AF%20%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%82%D9%86%D8%B9%20-%20%D8%AC3.pdf",
        "pdfName": "الإمداد بتيسير شرح على زاد المستقنع - ج3.pdf",
        "pdfSizeBytes": 18650068,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 651,
        "tocCount": 138,
        "compressedBytes": 295445,
        "sha256": "1c99becaf127c0e9a316cd6b44c34608a06dd456ef0c37ec1f9ded561697abae"
      }
    ]
  },
  "book-28": {
    "archiveItemId": "shar7-fat7-almageed-alfawzan",
    "volumesCount": 4,
    "pagesCount": 3404,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "corpusFileName": "book-28-v1",
        "archiveItemId": "shar7-fat7-almageed-alfawzan",
        "pdfUrl": "https://archive.org/download/shar7-fat7-almageed-alfawzan/%D8%B4%D8%B1%D8%AD_%D9%81%D8%AA%D8%AD_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%A8%D8%B4%D8%B1%D8%AD_%D9%83%D8%AA%D8%A7%D8%A8_%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF_%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86_1.pdf",
        "pdfName": "شرح_فتح_المجيد_بشرح_كتاب_التوحيد_للفوزان_1.pdf",
        "pdfSizeBytes": 30751753,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 836,
        "tocCount": 1,
        "compressedBytes": 451591,
        "sha256": "3b7cafc1ac563f718d8c969e65b47f7865e4f3ef928651a23f5848ca7a46f6f0"
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "corpusFileName": "book-28-v2",
        "archiveItemId": "shar7-fat7-almageed-alfawzan",
        "pdfUrl": "https://archive.org/download/shar7-fat7-almageed-alfawzan/%D8%B4%D8%B1%D8%AD_%D9%81%D8%AA%D8%AD_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%A8%D8%B4%D8%B1%D8%AD_%D9%83%D8%AA%D8%A7%D8%A8_%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF_%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86_2.pdf",
        "pdfName": "شرح_فتح_المجيد_بشرح_كتاب_التوحيد_للفوزان_2.pdf",
        "pdfSizeBytes": 32524853,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 918,
        "tocCount": 2,
        "compressedBytes": 475983,
        "sha256": "c0cb45fb70844244d61c43f59211b771d595af624e0a26ecd5b07db8bda1e440"
      },
      {
        "volumeNumber": 3,
        "title": "المجلد الثالث",
        "corpusFileName": "book-28-v3",
        "archiveItemId": "shar7-fat7-almageed-alfawzan",
        "pdfUrl": "https://archive.org/download/shar7-fat7-almageed-alfawzan/%D8%B4%D8%B1%D8%AD_%D9%81%D8%AA%D8%AD_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%A8%D8%B4%D8%B1%D8%AD_%D9%83%D8%AA%D8%A7%D8%A8_%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF_%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86_3.pdf",
        "pdfName": "شرح_فتح_المجيد_بشرح_كتاب_التوحيد_للفوزان_3.pdf",
        "pdfSizeBytes": 33196096,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 891,
        "tocCount": 0,
        "compressedBytes": 483550,
        "sha256": "c1246caaec015c4aa13cbf872ac964d8036dfc2ef063ba8868e133e6aebbe3f9"
      },
      {
        "volumeNumber": 4,
        "title": "المجلد الرابع",
        "corpusFileName": "book-28-v4",
        "archiveItemId": "shar7-fat7-almageed-alfawzan",
        "pdfUrl": "https://archive.org/download/shar7-fat7-almageed-alfawzan/%D8%B4%D8%B1%D8%AD_%D9%81%D8%AA%D8%AD_%D8%A7%D9%84%D9%85%D8%AC%D9%8A%D8%AF_%D8%A8%D8%B4%D8%B1%D8%AD_%D9%83%D8%AA%D8%A7%D8%A8_%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF_%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86_4.pdf",
        "pdfName": "شرح_فتح_المجيد_بشرح_كتاب_التوحيد_للفوزان_4.pdf",
        "pdfSizeBytes": 30017471,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 759,
        "tocCount": 1,
        "compressedBytes": 417027,
        "sha256": "03570a449953f9debb288ffd01910a14c419d45838af4d53a4ce88853797533a"
      }
    ]
  },
  "book-29": {
    "archiveItemId": "20260806_20260806_1859",
    "volumesCount": 1,
    "pagesCount": 519,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-29",
        "archiveItemId": "20260806_20260806_1859",
        "pdfUrl": "https://archive.org/download/20260806_20260806_1859/%D8%A7%D9%84%D9%85%D9%84%D8%AE%D8%B5%20%D9%81%D9%8A%20%D8%B4%D8%B1%D8%AD%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "الملخص في شرح كتاب التوحيد لصالح الفوزان.pdf",
        "pdfSizeBytes": 18556449,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 519,
        "tocCount": 1,
        "compressedBytes": 235617,
        "sha256": "2429b775a9d5d814079a0a2936c7c05bdab8619b5a30e2b9309cc36d5f9cf30f"
      }
    ]
  },
  "book-32": {
    "archiveItemId": "1014-pdf_202101",
    "volumesCount": 1,
    "pagesCount": 225,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-32",
        "archiveItemId": "1014-pdf_202101",
        "pdfUrl": "https://archive.org/download/1014-pdf_202101/1014%20pdf%20%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D9%85%D9%86%D8%B8%D9%88%D9%85%D8%A9%20%D8%A7%D9%84%D8%AD%D8%A7%D8%A6%D9%8A%D8%A9%20%D9%81%D9%8A%20%D8%B9%D9%82%D9%8A%D8%AF%D8%A9%20%D8%A3%D9%87%D9%84%20%D8%A7%D9%84%D8%B3%D9%86%D8%A9%20%D9%88%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D8%A9%20%D9%84%D9%84%D8%B4%D9%8A%D8%AE%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "1014 pdf شرح المنظومة الحائية في عقيدة أهل السنة والجماعة للشيخ الفوزان.pdf",
        "pdfSizeBytes": 5814858,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 225,
        "tocCount": 0,
        "compressedBytes": 133584,
        "sha256": "78814605fd68156943532eadf5fd70c0a0c680f49734f7d89b06b16e361a9387"
      }
    ]
  },
  "book-34": {
    "archiveItemId": "20260805_20260805_1538",
    "volumesCount": 1,
    "pagesCount": 543,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-34",
        "archiveItemId": "20260805_20260805_1538",
        "pdfUrl": "https://archive.org/download/20260805_20260805_1538/%D8%B4%D8%B1%D8%AD%20%D8%B1%D8%B3%D8%A7%D9%84%D8%A9%20%D8%A7%D9%84%D8%B9%D8%A8%D9%88%D8%AF%D9%8A%D8%A9%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح رسالة العبودية صالح الفوزان.pdf",
        "pdfSizeBytes": 20843305,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 543,
        "tocCount": 1,
        "compressedBytes": 291954,
        "sha256": "aa4e25e978e8bb4768110f537c75d71f00dfd0fc76581ed7463300d035e8f999"
      }
    ]
  },
  "book-35": {
    "archiveItemId": "20260810_20260810_1146",
    "volumesCount": 1,
    "pagesCount": 208,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-35",
        "archiveItemId": "20260810_20260810_1146",
        "pdfUrl": "https://archive.org/download/20260810_20260810_1146/%D8%B4%D8%B1%D8%AD%20%D9%81%D8%B6%D9%84%20%D8%A7%D9%84%D8%A5%D8%B3%D9%84%D8%A7%D9%85%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح فضل الإسلام لصالح الفوزان.pdf",
        "pdfSizeBytes": 19309913,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 208,
        "tocCount": 1,
        "compressedBytes": 133119,
        "sha256": "7f36d034d6d14d4627e4f1672e11e57320545bfe966988f2cfe18b1ecb167632"
      }
    ]
  },
  "book-36": {
    "archiveItemId": "20261110_20261110_0856",
    "volumesCount": 1,
    "pagesCount": 295,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-36",
        "archiveItemId": "20261110_20261110_0856",
        "pdfUrl": "https://archive.org/download/20261110_20261110_0856/%D8%B4%D8%B1%D8%AD%20%D9%85%D8%B3%D8%A7%D8%A6%D9%84%20%D8%A7%D9%84%D8%AC%D8%A7%D9%87%D9%84%D9%8A%D8%A9%20%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح مسائل الجاهلية للفوزان.pdf",
        "pdfSizeBytes": 13420253,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 295,
        "tocCount": 0,
        "compressedBytes": 176314,
        "sha256": "7ab7b7b148f1c58db6c9852891620d2a69751d605b825bc79be71a6915b968da"
      }
    ]
  },
  "book-37": {
    "archiveItemId": "20260810_20260810_1646",
    "volumesCount": 1,
    "pagesCount": 827,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-37",
        "archiveItemId": "20260810_20260810_1646",
        "pdfUrl": "https://archive.org/download/20260810_20260810_1646/%D8%B4%D8%B1%D8%AD%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D9%83%D8%A8%D8%A7%D8%A6%D8%B1%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "شرح كتاب الكبائر لصالح الفوزان.pdf",
        "pdfSizeBytes": 37692406,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 827,
        "tocCount": 4,
        "compressedBytes": 512853,
        "sha256": "50801202a3c0c7e4d8dbfd9b0ec0503060e0f7ddec700e30093ae8f0a0354ac3"
      }
    ]
  },
  "book-38": {
    "archiveItemId": "0_20260613_202606",
    "volumesCount": 1,
    "pagesCount": 536,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-38",
        "archiveItemId": "0_20260613_202606",
        "pdfUrl": "https://archive.org/download/0_20260613_202606/%D8%B4%D8%B1%D8%AD%20%D8%A7%D8%B5%D9%88%D9%84%20%D8%A7%D9%84%D8%A7%D9%8A%D9%85%D8%A7%D9%86-%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86_0.pdf",
        "pdfName": "شرح اصول الايمان-الفوزان_0.pdf",
        "pdfSizeBytes": 12630611,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 536,
        "tocCount": 7,
        "compressedBytes": 238339,
        "sha256": "f64b3206b9f264f18bae8282cc8859247a18c26945182ab2027f8237ad8f8782"
      }
    ]
  },
  "book-39": {
    "archiveItemId": "walaa_wa_albaraa_salih_alfawzan",
    "volumesCount": 1,
    "pagesCount": 24,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-39",
        "archiveItemId": "walaa_wa_albaraa_salih_alfawzan",
        "pdfUrl": "https://archive.org/download/walaa_wa_albaraa_salih_alfawzan/%D8%A7%D9%84%D9%88%D9%84%D8%A7%D8%A1%D9%8F%20%D9%88%20%D8%A7%D9%84%D8%A8%D8%B1%D8%A7%D8%A1%D9%8F%20%D9%84%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A8%D9%86%20%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "الولاءُ و البراءُ للشيخ صالح بن فوزان الفوزان.pdf",
        "pdfSizeBytes": 659654,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 24,
        "tocCount": 0,
        "compressedBytes": 12768,
        "sha256": "773ff1bccaa036919844ae9e7b3a11cb7f0b184945884079cfb22653f94748fd"
      }
    ]
  },
  "book-40": {
    "archiveItemId": "20251218_20251218_1315",
    "volumesCount": 1,
    "pagesCount": 27,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-40",
        "archiveItemId": "20251218_20251218_1315",
        "pdfUrl": "https://archive.org/download/20251218_20251218_1315/%D8%AD%D9%82%D9%8A%D9%82%D8%A9%20%D8%A7%D9%84%D8%AA%D8%B5%D9%88%D9%81%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "حقيقة التصوف الفوزان.pdf",
        "pdfSizeBytes": 3962108,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 27,
        "tocCount": 1,
        "compressedBytes": 19915,
        "sha256": "1d4c35097f3deee82bd14639eaa158ae32598759c4335c9b788fe3635b7f0991"
      }
    ]
  },
  "book-41": {
    "archiveItemId": "Pdf0635_201807",
    "volumesCount": 1,
    "pagesCount": 40,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-41",
        "archiveItemId": "Pdf0635_201807",
        "pdfUrl": "https://archive.org/download/Pdf0635_201807/%D8%A7%D9%82%D8%B1%D8%A7%20%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%20__%20%20%20%20%20%20%20%20pdf%20%20%20%20%D9%83%D8%AA%D8%A7%D8%A8%20%20%200635%20-%20%D8%A7%D9%84%D8%A8%D8%AF%D8%B9%D8%A9%20%D9%84%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "اقرا  اونلاين  __        pdf    كتاب   0635 - البدعة للشيخ صالح الفوزان.pdf",
        "pdfSizeBytes": 3264031,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 40,
        "tocCount": 2,
        "compressedBytes": 13774,
        "sha256": "5087c74df7581c4ffce0ddfb934febedcf48ceae8c17dff3e468fdaacff0e1ec"
      }
    ]
  },
  "book-43": {
    "archiveItemId": "20260804_20260804_1153",
    "volumesCount": 1,
    "pagesCount": 309,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-43",
        "archiveItemId": "20260804_20260804_1153",
        "pdfUrl": "https://archive.org/download/20260804_20260804_1153/%D8%B3%D9%84%D8%B3%D9%84%D8%A9%20%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D8%B1%D8%B3%D8%A7%D8%A6%D9%84%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "سلسلة شرح الرسائل صالح الفوزان.pdf",
        "pdfSizeBytes": 13734565,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 309,
        "tocCount": 1,
        "compressedBytes": 178432,
        "sha256": "57a778989fee1c404c441b41e4d3170b213f1a0fedc6674bac32f2a23f1b0dd0"
      }
    ]
  },
  "book-45": {
    "archiveItemId": "TawhidBook",
    "volumesCount": 1,
    "pagesCount": 131,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-45",
        "archiveItemId": "TawhidBook",
        "pdfUrl": "https://archive.org/download/TawhidBook/Tawhid_Book.pdf",
        "pdfName": "Tawhid_Book.pdf",
        "pdfSizeBytes": 9906690,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 131,
        "tocCount": 1,
        "compressedBytes": 62257,
        "sha256": "242158d56d55175914d9d12095f9d416f9850618c686a5ef51c5a347b3ed35eb"
      }
    ]
  },
  "book-47": {
    "archiveItemId": "aqidah-13067",
    "volumesCount": 1,
    "pagesCount": 63,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-47",
        "archiveItemId": "aqidah-13067",
        "pdfUrl": "https://archive.org/download/aqidah-13067/Aqidah13067_%D8%A7%D9%84%D8%AA%D9%83%D9%81%D9%8A%D8%B1_%D8%A8%D9%8A%D9%86_%D8%A7%D9%84%D8%A5%D9%81%D8%B1%D8%A7%D8%B7_%D9%88%D8%A7%D9%84%D8%AA%D9%81%D8%B1%D9%8A%D8%B7_%D8%B5%D8%A7%D9%84%D8%AD_%D8%A8%D9%86_%D9%81%D9%88%D8%B2%D8%A7%D9%86_%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "Aqidah13067_التكفير_بين_الإفراط_والتفريط_صالح_بن_فوزان_الفوزان.pdf",
        "pdfSizeBytes": 1807496,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 63,
        "tocCount": 0,
        "compressedBytes": 20381,
        "sha256": "434c6069fe0148d188cb87ec012a8f05efa33d20e4f0ce0739da2e814ee15255"
      }
    ]
  },
  "book-48": {
    "archiveItemId": "AAlexandrina-431113",
    "volumesCount": 1,
    "pagesCount": 111,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-48",
        "archiveItemId": "AAlexandrina-431113",
        "pdfUrl": "https://archive.org/download/AAlexandrina-431113/431113_%D8%A7%D9%84%D8%BA%D9%84%D9%88_%D9%81%D9%89_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D9%86%D8%B4%D8%A3%D8%AA%D9%87_%D9%85%D9%88%D9%82%D9%81_%D8%A7%D9%84%D8%A7%D8%B3%D9%84%D8%A7%D9%85_%D9%85%D9%86%D9%87_%D9%85%D8%B3%D8%A7%D8%A6%D9%84%D9%87_%D8%A7%D8%AB%D8%A7%D8%B1%D9%87_.pdf",
        "pdfName": "431113_الغلو_فى_الدين_نشأته_موقف_الاسلام_منه_مسائله_اثاره_.pdf",
        "pdfSizeBytes": 6595819,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 111,
        "tocCount": 0,
        "compressedBytes": 77755,
        "sha256": "104ba1a125706982c46cc275f02b5dc9f5ef7038589fa522aa8a47f4970eafb8"
      }
    ]
  },
  "book-50": {
    "archiveItemId": "nasai_yopmail_20180306_1545",
    "volumesCount": 1,
    "pagesCount": 736,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-50",
        "archiveItemId": "nasai_yopmail_20180306_1545",
        "pdfUrl": "https://archive.org/download/nasai_yopmail_20180306_1545/%D9%85%D8%AC%D9%85%D9%88%D8%B9%20%D9%81%D8%AA%D8%A7%D9%88%D9%89%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "مجموع فتاوى الشيخ صالح الفوزان.pdf",
        "pdfSizeBytes": 12635559,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 736,
        "tocCount": 1,
        "compressedBytes": 384914,
        "sha256": "7a4df210c04a815a1a45dfb7972a121f5c03a1baa0b8f2ea4ddba64b68b88a90"
      }
    ]
  },
  "book-53": {
    "archiveItemId": "Pdf3746",
    "volumesCount": 1,
    "pagesCount": 189,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-53",
        "archiveItemId": "Pdf3746",
        "pdfUrl": "https://archive.org/download/Pdf3746/%D9%83%D8%AA%D8%A7%D8%A8%20%20%20pdf%20%20%20%20%20%20%20%D8%A7%D9%82%D8%B1%D8%A7%20%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%203746%20-%20%D8%B4%D8%B1%D8%AD%20%D9%85%D9%86%D8%A7%D8%B3%D9%83%20%D8%A7%D9%84%D8%AD%D8%AC%20%D9%88%D8%A7%D9%84%D8%B9%D9%85%D8%B1%D8%A9%20%D8%B9%D9%84%D9%89%20%D8%B6%D9%88%D8%A1%20%20%D9%84%D9%84%D8%B4%D9%8A%D8%AE%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "كتاب   pdf       اقرا  اونلاين  3746 - شرح مناسك الحج والعمرة على ضوء  للشيخ الفوزان.pdf",
        "pdfSizeBytes": 2433135,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 189,
        "tocCount": 0,
        "compressedBytes": 78288,
        "sha256": "b18bd294d7176113a697db4682ce7f9556acb4dc4bb4fde6c763812570da7f5b"
      }
    ]
  },
  "book-54": {
    "archiveItemId": "alfirdwsiy2018_gmail_1994_201809",
    "volumesCount": 1,
    "pagesCount": 17,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-54",
        "archiveItemId": "alfirdwsiy2018_gmail_1994_201809",
        "pdfUrl": "https://archive.org/download/alfirdwsiy2018_gmail_1994_201809/%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86-%D9%85%D8%AE%D8%AA%D8%B5%D8%B1%20%D8%A3%D8%AD%D9%83%D8%A7%D9%85%20%D8%A7%D9%84%D8%AC%D9%86%D8%A7%D8%A6%D8%B2%20%20%D9%83%D8%AA%D8%A7%D8%A8%20%20%20%D8%A7%D9%82%D8%B1%D8%A7%20%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%201994.pdf",
        "pdfName": "صالح الفوزان-مختصر أحكام الجنائز  كتاب   اقرا  اونلاين  1994.pdf",
        "pdfSizeBytes": 191771,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "pdf_text",
        "pagesCount": 17,
        "tocCount": 2,
        "compressedBytes": 12048,
        "sha256": "6bc437879c9635de67abe733ac4827f4e5a235684e3560222ad4d82b927f0945"
      }
    ]
  },
  "book-56": {
    "archiveItemId": "20260216_20260216_1237",
    "volumesCount": 1,
    "pagesCount": 278,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-56",
        "archiveItemId": "20260216_20260216_1237",
        "pdfUrl": "https://archive.org/download/20260216_20260216_1237/%D9%81%D8%AA%D8%AD%20%D8%A7%D9%84%D9%88%D9%84%D9%8A%20%D8%A7%D9%84%D8%AD%D9%85%D9%8A%D8%AF%20%D9%81%D9%8A%20%D8%B4%D8%B1%D8%AD%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D8%AF%D8%B1%20%D8%A7%D9%84%D9%86%D8%B6%D9%8A%D8%AF%20%D9%81%D9%8A%20%D8%A5%D8%AE%D9%84%D8%A7%D8%B5%20%D9%83%D9%84%D9%85%D8%A9%20%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF%20%D9%84%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86.pdf",
        "pdfName": "فتح الولي الحميد في شرح كتاب الدر النضيد في إخلاص كلمة التوحيد للفوزان.pdf",
        "pdfSizeBytes": 9201567,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 278,
        "tocCount": 0,
        "compressedBytes": 203603,
        "sha256": "d4c695ae7a7285d777e16a308139ed536fa0d191a986322b0d2fd655af1db1e1"
      }
    ]
  },
  "book-58": {
    "archiveItemId": "1_20260213_20260213_1922",
    "volumesCount": 2,
    "pagesCount": 1093,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "المجلد الأول",
        "corpusFileName": "book-58-v1",
        "archiveItemId": "1_20260213_20260213_1922",
        "pdfUrl": "https://archive.org/download/1_20260213_20260213_1922/%D8%AA%D8%B9%D9%84%D9%8A%D9%82%D8%A7%D8%AA%20%D8%B9%D9%84%D9%89%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D9%81%D8%B1%D9%82%D8%A7%D9%86%20%D9%84%D8%A7%D8%A8%D9%86%20%D8%AA%D9%8A%D9%85%D9%8A%D8%A9%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20-%20%D8%AC1.pdf",
        "pdfName": "تعليقات على كتاب الفرقان لابن تيمية لصالح الفوزان - ج1.pdf",
        "pdfSizeBytes": 13784666,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 564,
        "tocCount": 0,
        "compressedBytes": 301029,
        "sha256": "7bea81b28866cfe2fdf20e3b2599f32a6cdaf5c814ff1c187e6977d1b004c0f9"
      },
      {
        "volumeNumber": 2,
        "title": "المجلد الثاني",
        "corpusFileName": "book-58-v2",
        "archiveItemId": "1_20260213_20260213_1922",
        "pdfUrl": "https://archive.org/download/1_20260213_20260213_1922/%D8%AA%D8%B9%D9%84%D9%8A%D9%82%D8%A7%D8%AA%20%D8%B9%D9%84%D9%89%20%D9%83%D8%AA%D8%A7%D8%A8%20%D8%A7%D9%84%D9%81%D8%B1%D9%82%D8%A7%D9%86%20%D9%84%D8%A7%D8%A8%D9%86%20%D8%AA%D9%8A%D9%85%D9%8A%D8%A9%20%D9%84%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20-%20%D8%AC2.pdf",
        "pdfName": "تعليقات على كتاب الفرقان لابن تيمية لصالح الفوزان - ج2.pdf",
        "pdfSizeBytes": 12866297,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 529,
        "tocCount": 0,
        "compressedBytes": 281016,
        "sha256": "98f333ab15a2fe03df811408deb687d481edc8bd9cc303ad062e97412cd64993"
      }
    ]
  },
  "book-59": {
    "archiveItemId": "ftawa-alfwzan-sfarenia",
    "volumesCount": 1,
    "pagesCount": 42,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-59",
        "archiveItemId": "ftawa-alfwzan-sfarenia",
        "pdfUrl": "https://archive.org/download/ftawa-alfwzan-sfarenia/%D9%81%D8%AA%D8%A7%D9%88%D9%89%20%D8%A7%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86%20%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D8%AE%D8%B1%D8%AC%D8%A9%20%D9%85%D9%86%20%D8%AF%D8%B1%D9%88%D8%B3%20%D8%B4%D8%B1%D8%AD%20%D8%A7%D9%84%D8%B3%D9%81%D8%A7%D8%B1%D9%8A%D9%86%D9%8A%D8%A9%20%D9%84%D9%84%D8%A5%D9%85%D8%A7%D9%85%20%D9%85%D8%AD%D9%85%D8%AF%20%D8%A7%D9%84%D8%B3%D9%81%D8%A7%D8%B1%D9%8A%D9%86%D9%8A%20%D8%A7%D9%84%D8%AD%D9%86%D8%A8%D9%84%D9%8A%20%20(424%20%D8%B3%D8%A4%D8%A7%D9%84%20%D9%88%D8%AC%D9%88%D8%A7%D8%A8)%20.pdf",
        "pdfName": "فتاوى الشيخ صالح الفوزان المستخرجة من دروس شرح السفارينية للإمام محمد السفاريني الحنبلي  (424 سؤال وجواب) .pdf",
        "pdfSizeBytes": 1064614,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "djvu_xml_ocr",
        "pagesCount": 42,
        "tocCount": 1,
        "compressedBytes": 29034,
        "sha256": "ca3d3c777d5df7918d2f77293a3cf886aac16503f405c402d90f748011522950"
      }
    ]
  },
  "book-60": {
    "archiveItemId": "alfirdwsiy2018_gmail_1987_201809",
    "volumesCount": 1,
    "pagesCount": 168,
    "hasTextCorpus": true,
    "hasTextLayer": true,
    "volumes": [
      {
        "volumeNumber": 1,
        "title": "مجلد واحد",
        "corpusFileName": "book-60",
        "archiveItemId": "alfirdwsiy2018_gmail_1987_201809",
        "pdfUrl": "https://archive.org/download/alfirdwsiy2018_gmail_1987_201809/%D8%B5%D8%A7%D9%84%D8%AD%20%D8%A7%D9%84%D9%81%D9%88%D8%B2%D8%A7%D9%86-%D8%AF%D8%B1%D9%88%D8%B3%20%D9%85%D9%86%20%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86%20%20%D9%83%D8%AA%D8%A7%D8%A8%20%20%20%D8%A7%D9%82%D8%B1%D8%A7%20%20%D8%A7%D9%88%D9%86%D9%84%D8%A7%D9%8A%D9%86%20%201987.pdf",
        "pdfName": "صالح الفوزان-دروس من القرآن  كتاب   اقرا  اونلاين  1987.pdf",
        "pdfSizeBytes": 1084525,
        "hasTextCorpus": true,
        "hasTextLayer": true,
        "textExtractionMethod": "pdf_text",
        "pagesCount": 168,
        "tocCount": 8,
        "compressedBytes": 117140,
        "sha256": "56a59976cda3ac8b2176f6f0355d1acabfd3c10fc79e8aaec0ce369ad19774ed"
      }
    ]
  }
};
