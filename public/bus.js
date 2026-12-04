/* GENESIS 22: SUST Bus Schedule — Precision Student Transit Console */
(function () {
  'use strict';

  var STOP_KEY = 'geb_sust_bus_stop_v1';
  var PIN_KEY = 'geb_sust_bus_pins_v1';
  var VIEW_KEY = 'geb_sust_bus_view_v1';

  var STOPS = {
    Campus: { bn: 'ক্যাম্পাস', en: 'Campus', landmark: 'প্রধান ফটক (১ কিলো) ও কেন্দ্রীয় গোলচত্বর বাস-বে' },
    'Modina Market': { bn: 'মদিনা মার্কেট', en: 'Modina Market', landmark: 'মদিনা মার্কেট পয়েন্ট ওভারব্রিজের পশ্চিম পাশ' },
    Subidbazar: { bn: 'সুবিদবাজার', en: 'Subidbazar', landmark: 'সুবিদবাজার পয়েন্ট ফুটওভার ব্রিজ সংলগ্ন মোড়' },
    Ambarkhana: { bn: 'আম্বরখানা', en: 'Ambarkhana', landmark: 'আম্বরখানা পয়েন্ট গোলচত্বর সংলগ্ন' },
    Lakkatura: { bn: 'লাক্কাতুরা', en: 'Lakkatura', landmark: 'লাক্কাতুরা গলফ ক্লাব ও চা-বাগান গেইট' },
    Eidgah: { bn: 'ঈদগাহ', en: 'Eidgah', landmark: 'শাহী ঈদগাহ ময়দান প্রধান ফটক সংলগ্ন' },
    Baluchor: { bn: 'বালুচর', en: 'Baluchor', landmark: 'বালুচর পয়েন্ট ও টুলটিকর মসজিদ মোড়' },
    Tilagor: { bn: 'টিলাগড়', en: 'Tilagor', landmark: 'টিলাগড় পয়েন্ট (এমসি কলেজ / তামাবিল রোড)' },
    Shibgonj: { bn: 'শিবগঞ্জ', en: 'Shibgonj', landmark: 'শিবগঞ্জ বাজার মেইন পয়েন্ট' },
    Kumarpara: { bn: 'কুমারপাড়া', en: 'Kumarpara', landmark: 'কুমারপাড়া পয়েন্ট ও কাজীটুলা সড়ক মুখ' },
    Naiorpul: { bn: 'নাইওরপুল', en: 'Naiorpul', landmark: 'নাইওরপুল পয়েন্ট (রামকৃষ্ণ মিশন মোড়)' },
    'Jail Road': { bn: 'জেল রোড', en: 'Jail Road', landmark: 'জেল রোড পয়েন্ট ও ওসমানী উদ্যান মুখ' },
    'Nayasarak Point': { bn: 'নয়াসড়ক পয়েন্ট', en: 'Nayasarak', landmark: 'নয়াসড়ক চার্চ মোড় সংলগ্ন' },
    Chouhatta: { bn: 'চৌহাট্টা', en: 'Chouhatta', landmark: 'চৌহাট্টা পয়েন্ট / আলিয়া মাদ্রাসা মাঠ সংলগ্ন' },
    Zindabazar: { bn: 'জিন্দাবাজার', en: 'Zindabazar', landmark: 'জিন্দাবাজার কেন্দ্রীয় পয়েন্ট' },
    Rikabibazar: { bn: 'রিকাবীবাজার', en: 'Rikabibazar', landmark: 'রিকাবীবাজার পয়েন্ট ও জেলা স্টেডিয়াম গেইট' },
    'Osmani Shishu Udyan': { bn: 'ওসমানী শিশু উদ্যান', en: 'Shishu Udyan', landmark: 'ধোপাদিঘীরপাড় ওসমানী শিশু উদ্যান গেইট' },
    'Bondor Point': { bn: 'বন্দর পয়েন্ট', en: 'Bondor Point', landmark: 'বন্দরবাজার সিটি পয়েন্ট' },
    'Court Point': { bn: 'কোর্ট পয়েন্ট', en: 'Court Point', landmark: 'জজ কোর্ট ও মধুবন মার্কেট সংলগ্ন' },
    Taltala: { bn: 'তালতলা', en: 'Taltala', landmark: 'তালতলা পয়েন্ট ও ফায়ার সার্ভিস মোড়' },
    'Sheikhghat Point': { bn: 'শেখঘাট পয়েন্ট', en: 'Sheikhghat', landmark: 'শেখঘাট জিতু মিয়ার পয়েন্ট' },
    Kadamtali: { bn: 'কদমতলী', en: 'Kadamtali', landmark: 'কদমতলী পয়েন্ট ও কেন্দ্রীয় বাস টার্মিনাল' }
  };

  var STOP_OPTIONS = [
    'Modina Market', 'Subidbazar', 'Ambarkhana', 'Rikabibazar', 'Chouhatta', 'Zindabazar',
    'Eidgah', 'Naiorpul', 'Kumarpara', 'Shibgonj', 'Tilagor', 'Baluchor',
    'Lakkatura', 'Kadamtali', 'Bondor Point', 'Jail Road', 'Nayasarak Point',
    'Court Point', 'Taltala', 'Sheikhghat Point', 'Osmani Shishu Udyan'
  ];

  var EDGE_MINS = {
    'Campus|Modina Market': 6,
    'Campus|Subidbazar': 10,
    'Campus|Ambarkhana': 15,
    'Campus|Rikabibazar': 14,
    'Modina Market|Subidbazar': 4,
    'Modina Market|Ambarkhana': 9,
    'Subidbazar|Ambarkhana': 6,
    'Subidbazar|Rikabibazar': 5,
    'Ambarkhana|Lakkatura': 7,
    'Ambarkhana|Eidgah': 6,
    'Ambarkhana|Chouhatta': 6,
    'Eidgah|Baluchor': 5,
    'Eidgah|Kumarpara': 6,
    'Baluchor|Tilagor': 6,
    'Tilagor|Shibgonj': 5,
    'Shibgonj|Naiorpul': 6,
    'Naiorpul|Kumarpara': 4,
    'Naiorpul|Jail Road': 4,
    'Naiorpul|Kadamtali': 9,
    'Naiorpul|Osmani Shishu Udyan': 4,
    'Kumarpara|Chouhatta': 5,
    'Jail Road|Nayasarak Point': 3,
    'Jail Road|Chouhatta': 4,
    'Nayasarak Point|Chouhatta': 4,
    'Chouhatta|Rikabibazar': 5,
    'Chouhatta|Zindabazar': 4,
    'Rikabibazar|Sheikhghat Point': 4,
    'Osmani Shishu Udyan|Bondor Point': 4,
    'Bondor Point|Court Point': 3,
    'Court Point|Taltala': 4,
    'Taltala|Sheikhghat Point': 4
  };

  function segMinutes(a, b) {
    return EDGE_MINS[a + '|' + b] || EDGE_MINS[b + '|' + a] || 5;
  }

  function computeStopEtas(trip) {
    var out = [];
    var acc = trip.mins;
    for (var i = 0; i < trip.stops.length; i++) {
      if (i > 0) acc += segMinutes(trip.stops[i - 1], trip.stops[i]);
      out.push({ stop: trip.stops[i], mins: acc });
    }
    return out;
  }

  // Official SUST Student Bus Trips (Effective 11/06/2026) — Staff trips strictly excluded
  var TRIPS = [
    // ---- Morning City -> Campus ----
    {
      id: 't_az_0825',
      bus: 'টাটা বাস · সি. মে. স ১১-০০১৪',
      driver: 'মোঃ আজির উদ্দিন',
      dir: 'to-campus',
      mins: 8 * 60 + 25,
      timeLabel: '8:25 AM',
      timeBn: 'সকাল ৮:২৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৪৫',
      slotKey: 'morning',
      stops: ['Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_fh_0825',
      bus: 'টাটা বাস · সি. মে. স ১১-০০১৩',
      driver: 'মোঃ ফরহাদ হোসেন',
      dir: 'to-campus',
      mins: 8 * 60 + 25,
      timeLabel: '8:25 AM',
      timeBn: 'সকাল ৮:২৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৫০',
      slotKey: 'morning',
      stops: ['Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_mn_0825',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০২',
      driver: 'মোহাম্মদ মনসুর',
      dir: 'to-campus',
      mins: 8 * 60 + 25,
      timeLabel: '8:25 AM',
      timeBn: 'সকাল ৮:২৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৪৫',
      slotKey: 'morning',
      stops: ['Kadamtali', 'Naiorpul', 'Kumarpara', 'Chouhatta', 'Ambarkhana', 'Subidbazar', 'Modina Market', 'Campus']
    },
    {
      id: 't_shb_0830',
      bus: 'টাটা বাস · সিলেট. স ১১-০০১১',
      driver: 'মোঃ শিব্বির আহমদ',
      dir: 'to-campus',
      mins: 8 * 60 + 30,
      timeLabel: '8:30 AM',
      timeBn: 'সকাল ৮:৩০',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৫০',
      slotKey: 'morning',
      stops: ['Naiorpul', 'Jail Road', 'Nayasarak Point', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_shn_0830',
      bus: 'মিতসুবিশি · সিলেট. চ ০৮-০০০১',
      driver: 'মোঃ শাহিন মিয়া',
      dir: 'to-campus',
      mins: 8 * 60 + 30,
      timeLabel: '8:30 AM',
      timeBn: 'সকাল ৮:৩০',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৫০',
      slotKey: 'morning',
      stops: ['Naiorpul', 'Jail Road', 'Nayasarak Point', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_shd_0830',
      bus: 'টাটা বাস · সিলেট. চ ০৮-০০০৩',
      driver: 'সাহেদ আহমদ',
      dir: 'to-campus',
      mins: 8 * 60 + 30,
      timeLabel: '8:30 AM',
      timeBn: 'সকাল ৮:৩০',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৪৫',
      slotKey: 'morning',
      stops: ['Lakkatura', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_sr_0830',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০১',
      driver: 'মোঃ শাহেদুর রহমান',
      dir: 'to-campus',
      mins: 8 * 60 + 30,
      timeLabel: '8:30 AM',
      timeBn: 'সকাল ৮:৩০',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৪৫',
      slotKey: 'morning',
      stops: ['Osmani Shishu Udyan', 'Bondor Point', 'Court Point', 'Taltala', 'Sheikhghat Point', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_ab_0835',
      bus: 'টাটা বাস · সিলেট স ১১-০০০৪',
      driver: 'মোঃ আবজল মিয়া',
      dir: 'to-campus',
      mins: 8 * 60 + 35,
      timeLabel: '8:35 AM',
      timeBn: 'সকাল ৮:৩৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৫০',
      slotKey: 'morning',
      stops: ['Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_dh_0835',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০৪',
      driver: 'ধীরেন দাস',
      dir: 'to-campus',
      mins: 8 * 60 + 35,
      timeLabel: '8:35 AM',
      timeBn: 'সকাল ৮:৩৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৭:৫০',
      slotKey: 'morning',
      stops: ['Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_mn_0925',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০২',
      driver: 'মোহাম্মদ মনসুর',
      dir: 'to-campus',
      mins: 9 * 60 + 25,
      timeLabel: '9:25 AM',
      timeBn: 'সকাল ৯:২৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৮:৫০',
      slotKey: 'morning',
      stops: ['Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_shn_0930',
      bus: 'মিতসুবিশি · সিলেট. চ ০৮-০০০১',
      driver: 'মোঃ শাহিন মিয়া',
      dir: 'to-campus',
      mins: 9 * 60 + 30,
      timeLabel: '9:30 AM',
      timeBn: 'সকাল ৯:৩০',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৮:৫০',
      slotKey: 'morning',
      stops: ['Naiorpul', 'Jail Road', 'Nayasarak Point', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_rh_0930',
      bus: 'বাস · সি. মে. স ১১-০০২৩',
      driver: 'রাহাত আহমদ',
      dir: 'to-campus',
      mins: 9 * 60 + 30,
      timeLabel: '9:30 AM',
      timeBn: 'সকাল ৯:৩০',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৮:৫০',
      slotKey: 'morning',
      stops: ['Lakkatura', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_dh_0935',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০৪',
      driver: 'ধীরেন দাস',
      dir: 'to-campus',
      mins: 9 * 60 + 35,
      timeLabel: '9:35 AM',
      timeBn: 'সকাল ৯:৩৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৯:০০',
      slotKey: 'morning',
      stops: ['Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_sr_0935',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০১',
      driver: 'মোঃ শাহেদুর রহমান',
      dir: 'to-campus',
      mins: 9 * 60 + 35,
      timeLabel: '9:35 AM',
      timeBn: 'সকাল ৯:৩৫',
      campusLeaveNote: 'ক্যাম্পাস থেকে ৯:০০',
      slotKey: 'morning',
      stops: ['Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },

    // ---- 01:10 PM Campus -> City ----
    {
      id: 't_az_1310',
      bus: 'টাটা বাস · সি. মে. স ১১-০০১৪',
      driver: 'মোঃ আজির উদ্দিন',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Ambarkhana', 'Eidgah', 'Baluchor', 'Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Chouhatta', 'Rikabibazar', 'Campus']
    },
    {
      id: 't_fh_1310',
      bus: 'টাটা বাস · সি. মে. স ১১-০০১৩',
      driver: 'মোঃ ফরহাদ হোসেন',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Ambarkhana', 'Eidgah', 'Baluchor', 'Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Chouhatta', 'Rikabibazar', 'Campus']
    },
    {
      id: 't_shb_1310',
      bus: 'টাটা বাস · সিলেট. স ১১-০০১১',
      driver: 'মোঃ শিব্বির আহমদ',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Subidbazar', 'Rikabibazar', 'Chouhatta', 'Kumarpara', 'Naiorpul', 'Jail Road', 'Chouhatta', 'Rikabibazar', 'Campus']
    },
    {
      id: 't_shd_1310',
      bus: 'টাটা বাস · সিলেট. চ ০৮-০০০৩',
      driver: 'সাহেদ আহমদ',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Lakkatura', 'Campus']
    },
    {
      id: 't_sy_1310',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০৩',
      driver: 'মোঃ সায়েক আহমদ',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Eidgah', 'Campus']
    },
    {
      id: 't_ab_1310',
      bus: 'টাটা বাস · সিলেট স ১১-০০০৪',
      driver: 'মোঃ আবজল মিয়া',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Ambarkhana', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_rh_1310',
      bus: 'বাস · সি. মে. স ১১-০০২৩',
      driver: 'রাহাত আহমদ',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Eidgah', 'Campus']
    },
    {
      id: 't_shm_1310',
      bus: 'টাটা বাস · সিলেট. স ১১-০০০৯',
      driver: 'মোঃ শাহেদ মিয়া',
      dir: 'from-campus',
      mins: 13 * 60 + 10,
      timeLabel: '1:10 PM',
      timeBn: 'বেলা ১:১০',
      slotKey: 'noon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Eidgah', 'Campus']
    },

    // ---- 04:20 PM Campus -> City ----
    {
      id: 't_az_1620',
      bus: 'টাটা বাস · সি. মে. স ১১-০০১৪',
      driver: 'মোঃ আজির উদ্দিন',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Ambarkhana', 'Eidgah', 'Baluchor', 'Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Chouhatta', 'Rikabibazar', 'Campus']
    },
    {
      id: 't_fh_1620',
      bus: 'টাটা বাস · সি. মে. স ১১-০০১৩',
      driver: 'মোঃ ফরহাদ হোসেন',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Ambarkhana', 'Eidgah', 'Baluchor', 'Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Chouhatta', 'Rikabibazar', 'Campus']
    },
    {
      id: 't_shb_1620',
      bus: 'টাটা বাস · সিলেট. স ১১-০০১১',
      driver: 'মোঃ শিব্বির আহমদ',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Modina Market', 'Subidbazar', 'Rikabibazar', 'Chouhatta', 'Kumarpara', 'Naiorpul', 'Osmani Shishu Udyan', 'Bondor Point', 'Court Point', 'Taltala', 'Sheikhghat Point', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_shn_1620',
      bus: 'মিতসুবিশি · সিলেট. চ ০৮-০০০১',
      driver: 'মোঃ শাহিন মিয়া',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Subidbazar', 'Ambarkhana', 'Eidgah', 'Kumarpara', 'Naiorpul', 'Kadamtali', 'Campus']
    },
    {
      id: 't_shd_1620',
      bus: 'টাটা বাস · সিলেট. চ ০৮-০০০৩',
      driver: 'সাহেদ আহমদ',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Lakkatura', 'Campus']
    },
    {
      id: 't_mn_1620',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০২',
      driver: 'মোহাম্মদ মনসুর',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Ambarkhana', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_ab_1620',
      bus: 'টাটা বাস · সিলেট স ১১-০০০৪',
      driver: 'মোঃ আবজল মিয়া',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Eidgah', 'Campus']
    },
    {
      id: 't_rh_1620',
      bus: 'বাস · সি. মে. স ১১-০০২৩',
      driver: 'রাহাত আহমদ',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Eidgah', 'Campus']
    },
    {
      id: 't_dh_1620',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০৪',
      driver: 'ধীরেন দাস',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_sr_1620',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০১',
      driver: 'মোঃ শাহেদুর রহমান',
      dir: 'from-campus',
      mins: 16 * 60 + 20,
      timeLabel: '4:20 PM',
      timeBn: 'বিকাল ৪:২০',
      slotKey: 'afternoon',
      stops: ['Campus', 'Ambarkhana', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },

    // ---- 05:10 PM & 05:40 PM ----
    {
      id: 't_zin_1710',
      bus: 'ছাত্র/ছাত্রী বাস · ক্যাম্পাস → জিন্দাবাজার',
      driver: 'নিয়মিত বিকাল ট্রিপ',
      dir: 'from-campus',
      mins: 17 * 60 + 10,
      timeLabel: '5:10 PM',
      timeBn: 'বিকাল ৫:১০',
      tag: 'জিন্দাবাজার ট্রিপ',
      slotKey: 'late-afternoon',
      stops: ['Campus', 'Modina Market', 'Subidbazar', 'Rikabibazar', 'Chouhatta', 'Zindabazar']
    },
    {
      id: 't_ch_1740',
      bus: 'পর্যায়ক্রমে ০২টি বাস',
      driver: 'রোস্টার রোটেশন ট্রিপ',
      dir: 'to-campus',
      mins: 17 * 60 + 40,
      timeLabel: '5:40 PM',
      timeBn: 'বিকাল ৫:৪০',
      tag: 'চৌহাট্টা → ক্যাম্পাস',
      slotKey: 'late-afternoon',
      stops: ['Chouhatta', 'Rikabibazar', 'Subidbazar', 'Modina Market', 'Campus']
    },

    // ---- 07:10 PM & 08:10 PM ----
    {
      id: 't_shn_1910',
      bus: 'মিতসুবিশি · সিলেট. চ ০৮-০০০১',
      driver: 'মোঃ শাহিন মিয়া',
      dir: 'from-campus',
      mins: 19 * 60 + 10,
      timeLabel: '7:10 PM',
      timeBn: 'রাত ৭:১০',
      slotKey: 'evening',
      stops: ['Campus', 'Ambarkhana', 'Eidgah', 'Baluchor', 'Tilagor', 'Shibgonj', 'Naiorpul', 'Kumarpara', 'Eidgah', 'Ambarkhana', 'Subidbazar', 'Campus']
    },
    {
      id: 't_shm_1910',
      bus: 'টাটা বাস · সিলেট. স ১১-০০০৯',
      driver: 'মোঃ শাহেদ মিয়া',
      dir: 'from-campus',
      mins: 19 * 60 + 10,
      timeLabel: '7:10 PM',
      timeBn: 'রাত ৭:১০',
      slotKey: 'evening',
      stops: ['Campus', 'Modina Market', 'Ambarkhana', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_shd_2010',
      bus: 'টাটা বাস · সিলেট. চ ০৮-০০০৩',
      driver: 'সাহেদ আহমদ',
      dir: 'from-campus',
      mins: 20 * 60 + 10,
      timeLabel: '8:10 PM',
      timeBn: 'রাত ৮:১০',
      tag: 'লাইব্রেরী ট্রিপ',
      slotKey: 'evening',
      stops: ['Campus', 'Ambarkhana', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    },
    {
      id: 't_sy_2010',
      bus: 'টাটা বাস · সি. মে. স ১১-০০০৩',
      driver: 'মোঃ সায়েক আহমদ',
      dir: 'from-campus',
      mins: 20 * 60 + 10,
      timeLabel: '8:10 PM',
      timeBn: 'রাত ৮:১০',
      tag: 'লাইব্রেরী ট্রিপ',
      slotKey: 'evening',
      stops: ['Campus', 'Ambarkhana', 'Chouhatta', 'Rikabibazar', 'Subidbazar', 'Campus']
    }
  ];

  TRIPS.forEach(function (t) {
    t.etas = computeStopEtas(t);
  });

  var WAVE_LABELS = {
    morning: { title: 'সকাল · শহর থেকে ক্যাম্পাস', sub: '৮:২৫ AM – ৯:৩৫ AM' },
    noon: { title: 'দুপুর ১:১০ PM · ক্যাম্পাস থেকে শহর', sub: '৮টি রুট' },
    afternoon: { title: 'বিকাল ৪:২০ PM · ক্যাম্পাস থেকে শহর', sub: '১০টি রুট' },
    'late-afternoon': { title: 'বিকাল ৫:১০ ও ৫:৪০ PM', sub: 'জিন্দাবাজার ও চৌহাট্টা সংযোগ' },
    evening: { title: 'রাত ৭:১০ ও ৮:১০ PM', sub: 'সন্ধ্যাকালীন ও লাইব্রেরী ট্রিপ' }
  };

  var WAVE_ORDER = ['morning', 'noon', 'afternoon', 'late-afternoon', 'evening'];

  var SVG_BUS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>';
  var SVG_SHARE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
  var SVG_PIN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  var SVG_DL = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var bnNum = function (n) {
    return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; });
  };
  var toast = function (m) {
    if (window.__gebToast) window.__gebToast(m);
  };

  function minsToTimeStr(totalMins) {
    var mNorm = ((Math.round(totalMins) % 1440) + 1440) % 1440;
    var h = Math.floor(mNorm / 60);
    var m = mNorm % 60;
    var ap = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12 || 12;
    return h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function getSavedStop() {
    try {
      var v = localStorage.getItem(STOP_KEY) || '';
      return STOPS[v] ? v : '';
    } catch (_) { return ''; }
  }

  function saveStop(stop) {
    try {
      if (stop) localStorage.setItem(STOP_KEY, stop);
      else localStorage.removeItem(STOP_KEY);
    } catch (_) {}
  }

  function formatDiffBn(diffMins) {
    if (diffMins <= 0) return 'এখনই ছাড়ছে';
    if (diffMins < 60) return 'আর ' + bnNum(diffMins) + ' মিনিট বাকি';
    var h = Math.floor(diffMins / 60);
    var m = diffMins % 60;
    return 'আর ' + bnNum(h) + ' ঘণ্টা ' + (m ? bnNum(m) + ' মি.' : '');
  }

  function nowSylhetInfo() {
    var d = new Date();
    var mins = d.getHours() * 60 + d.getMinutes();
    var dayIdx = d.getDay();
    var daysBn = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
    var timeStr = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return {
      mins: mins,
      dayIdx: dayIdx,
      dayBn: daysBn[dayIdx] || '',
      isWeekend: dayIdx === 5 || dayIdx === 6,
      timeStr: timeStr
    };
  }

  function stopEtaForTrip(trip, stopKey) {
    if (!stopKey) return trip.mins;
    var match = trip.etas.find(function (e) { return e.stop === stopKey; });
    return match ? match.mins : trip.mins;
  }

  function tripMatchesStop(t, stop) {
    return !stop || t.stops.indexOf(stop) !== -1;
  }

  function tripMatchesQuery(t, q) {
    if (!q) return true;
    var ql = q.toLowerCase();
    var hay = [t.bus, t.driver, t.timeLabel, t.timeBn, t.tag || ''].concat(
      t.stops.map(function (s) {
        var meta = STOPS[s];
        return meta ? (s + ' ' + meta.bn + ' ' + meta.en) : s;
      })
    ).join(' ').toLowerCase();
    return hay.indexOf(ql) !== -1;
  }

  function nextTripFor(dir, stop, nowMins) {
    var pool = TRIPS.filter(function (t) {
      return t.dir === dir && tripMatchesStop(t, stop);
    }).map(function (t) {
      return { trip: t, etaMins: stop ? stopEtaForTrip(t, stop) : t.mins };
    }).sort(function (a, b) { return a.etaMins - b.etaMins; });

    if (!pool.length) return null;

    var sameDay = pool.filter(function (x) { return x.etaMins >= nowMins - 2; });
    if (sameDay.length) {
      var target = sameDay[0].etaMins;
      var concurrent = sameDay.filter(function (x) { return x.trip.mins === sameDay[0].trip.mins; });
      return {
        trip: sameDay[0].trip,
        etaMins: target,
        countAtTime: concurrent.length,
        diff: Math.max(0, target - nowMins),
        tomorrow: false
      };
    }
    var first = pool[0];
    return {
      trip: first.trip,
      etaMins: first.etaMins,
      countAtTime: pool.filter(function (x) { return x.trip.mins === first.trip.mins; }).length,
      diff: 24 * 60 - nowMins + first.etaMins,
      tomorrow: true
    };
  }

  var savedPins = loadJson(PIN_KEY, []);
  var state = {
    dir: 'all',
    slot: 'all',
    stop: getSavedStop(),
    query: '',
    viewMode: loadJson(VIEW_KEY, 'cards') === 'table' ? 'table' : 'cards',
    pins: Array.isArray(savedPins) ? savedPins.slice(0, 3) : [],
    notice: { active: false }
  };

  async function fetchBusNotice() {
    try {
      var res = await fetch('/api/bus/live', { cache: 'no-store' });
      if (!res.ok) return;
      var data = await res.json();
      if (data && data.ok && data.notice) {
        state.notice = data.notice;
        render();
      }
    } catch (_) {}
  }

  async function shareTrip(tripId) {
    var trip = TRIPS.find(function (t) { return t.id === tripId; });
    if (!trip) return;
    var stopBn = state.stop && STOPS[state.stop] ? STOPS[state.stop].bn : '';
    var eta = state.stop ? minsToTimeStr(stopEtaForTrip(trip, state.stop)) : trip.timeLabel;
    var routeBn = trip.stops.map(function (s) { return STOPS[s] ? STOPS[s].bn : s; }).join(' → ');
    var text = 'SUST Bus (' + trip.timeLabel + '):\n' +
      (stopBn ? stopBn + ' আনুমানিক সময়: ~' + eta + '\n' : '') +
      'গাড়ি: ' + trip.bus + (trip.driver ? ' · ' + trip.driver : '') + '\n' +
      'রুট: ' + routeBn;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'SUST Bus · ' + trip.timeLabel, text: text });
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(text);
      toast('বাসের রুট কপি হয়েছে — সহজেই শেয়ার করুন');
    } catch (_) {}
  }

  function downloadScheduleCard() {
    var stopKey = state.stop || 'Ambarkhana';
    var stopInfo = STOPS[stopKey] || STOPS.Ambarkhana;
    var toList = TRIPS.filter(function (t) { return t.dir === 'to-campus' && tripMatchesStop(t, stopKey); });
    var fromList = TRIPS.filter(function (t) { return t.dir === 'from-campus' && tripMatchesStop(t, stopKey); });

    var W = 900;
    var H = 1480;
    var cvs = document.createElement('canvas');
    cvs.width = W;
    cvs.height = H;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#07111E');
    bg.addColorStop(1, '#091526');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#34D399';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('SUST TRANSIT · STUDENT PASS', 56, 82);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(stopInfo.bn + ' (' + stopInfo.en + ')', 56, 146);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '22px sans-serif';
    ctx.fillText(stopInfo.landmark || '', 56, 190, W - 112);

    function drawGroup(title, list, startY, accent) {
      ctx.fillStyle = accent;
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(title, 56, startY);
      var y = startY + 46;
      var shown = list.slice(0, 8);
      if (!shown.length) {
        ctx.fillStyle = '#94A3B8';
        ctx.font = '22px sans-serif';
        ctx.fillText('এই দিকে সরাসরি রুট নেই', 56, y);
        return y + 50;
      }
      shown.forEach(function (t) {
        var eta = minsToTimeStr(stopEtaForTrip(t, stopKey));
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(56, y - 30, W - 112, 74);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 28px monospace';
        ctx.fillText(t.timeLabel, 74, y + 6);
        ctx.fillStyle = accent;
        ctx.font = 'bold 21px monospace';
        ctx.fillText('~' + eta, 250, y + 4);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '20px sans-serif';
        ctx.fillText(t.stops.map(function (s) { return STOPS[s] ? STOPS[s].bn : s; }).join(' → '), 74, y + 32, W - 148);
        y += 88;
      });
      return y + 18;
    }

    var yNext = drawGroup('শহর → ক্যাম্পাস', toList, 270, '#34D399');
    drawGroup('ক্যাম্পাস → শহর ও লাইব্রেরী', fromList, Math.max(yNext + 10, 720), '#FBBF24');

    ctx.fillStyle = '#64748B';
    ctx.font = '20px monospace';
    ctx.fillText('EFFECTIVE 11/06/2026 · NO STAFF TRIPS · GENESIS 22 GEB SUST', 56, H - 52);

    var a = document.createElement('a');
    a.href = cvs.toDataURL('image/png');
    a.download = 'sust-bus-' + stopKey.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png';
    a.click();
    toast(stopInfo.bn + '-এর অফলাইন শিডিউল কার্ড ডাউনলোড হয়েছে');
  }

  function renderAdminNotice() {
    var n = state.notice;
    if (!n || !n.active) return '';
    return '<div class="bus-notice-banner is-' + esc(n.mode || 'normal') + '">' +
      '<strong>' + esc(n.bannerTitle || 'পরিবহন দপ্তরের জরুরি ঘোষণা') + '</strong>' +
      (n.bannerText ? '<span>' + esc(n.bannerText) + '</span>' : '') +
      (n.specialTripNote ? '<small>' + esc(n.specialTripNote) + '</small>' : '') +
    '</div>';
  }

  function renderDepartureCard(title, dir, clock) {
    var res = nextTripFor(dir, state.stop, clock.mins);
    var railCls = dir === 'to-campus' ? 'is-up' : 'is-down';
    if (!res) {
      return '<div class="bus-dep-card ' + railCls + '">' +
        '<div class="bus-dep-top"><span class="bus-dep-kicker">' + esc(title) + '</span></div>' +
        '<div class="bus-dep-empty">নির্বাচিত স্টপেজে এই দিকে সরাসরি বাস নেই।</div>' +
      '</div>';
    }
    var t = res.trip;
    var stopBn = state.stop && STOPS[state.stop] ? STOPS[state.stop].bn : '';
    var timeMain = state.stop ? minsToTimeStr(res.etaMins) : t.timeLabel;
    var cdLabel = res.tomorrow ? 'আগামীকাল · ' + timeMain : formatDiffBn(res.diff);

    var urgentCls = '';
    if (!res.tomorrow) {
      urgentCls = res.diff <= 10 ? ' hot' : ' live';
    }

    var trackNodes = t.stops.map(function (s, idx) {
      var label = STOPS[s] ? STOPS[s].bn : s;
      var hit = state.stop && s === state.stop;
      var ep = idx === 0 || idx === t.stops.length - 1;
      return '<span class="bus-dep-node' + (hit ? ' hit' : ep ? ' ep' : '') + '">' + esc(label) + '</span>' +
        (idx < t.stops.length - 1 ? '<span class="bus-dep-sep" aria-hidden="true">›</span>' : '');
    }).join('');

    return '<div class="bus-dep-card ' + railCls + (!res.tomorrow ? ' active' : '') + '">' +
      '<div class="bus-dep-top">' +
        '<span class="bus-dep-kicker">' + esc(title) + (stopBn ? ' · ' + esc(stopBn) : '') + '</span>' +
        '<span class="bus-dep-cd' + urgentCls + '">' + esc(cdLabel) + '</span>' +
      '</div>' +
      '<div class="bus-dep-main">' +
        '<div class="bus-dep-time">' + esc(timeMain) + '</div>' +
        '<div class="bus-dep-sub">' +
          (state.stop ? 'মূল ছাড়া ' + esc(t.timeLabel) : esc(t.timeBn)) +
          (res.countAtTime > 1 ? ' · ' + bnNum(res.countAtTime) + 'টি বাস একসাথে' : '') +
        '</div>' +
      '</div>' +
      '<div class="bus-dep-track">' + trackNodes + '</div>' +
      '<div class="bus-dep-foot">' +
        '<span>' + SVG_BUS + ' ' + esc(t.bus) + (t.driver ? ' · ' + esc(t.driver) : '') + '</span>' +
        '<button type="button" class="bus-icon-btn" data-bus-share="' + esc(t.id) + '" title="রুট কপি ও শেয়ার করুন">' + SVG_SHARE + ' <span>শেয়ার</span></button>' +
      '</div>' +
    '</div>';
  }

  function renderMetroCard(t, clock, nextToMins, nextFromMins) {
    var stopEta = state.stop ? stopEtaForTrip(t, state.stop) : t.mins;
    var isNext = (t.dir === 'to-campus' && nextToMins === stopEta) || (t.dir === 'from-campus' && nextFromMins === stopEta);
    var isPast = stopEta < clock.mins - 5;
    var isPinned = state.pins.indexOf(t.id) !== -1;

    var startName = STOPS[t.stops[0]] ? STOPS[t.stops[0]].bn : t.stops[0];
    var endName = STOPS[t.stops[t.stops.length - 1]] ? STOPS[t.stops[t.stops.length - 1]].bn : t.stops[t.stops.length - 1];
    var dirTag = t.tag || (startName + ' → ' + endName);

    var statusHtml = isNext
      ? '<span class="bus-status-dot live">পরবর্তী</span>'
      : isPast
        ? '<span class="bus-status-dot past">সম্পন্ন</span>'
        : '<span class="bus-status-dot">আসন্ন</span>';

    var routeTrack = t.stops.map(function (s, idx) {
      var label = STOPS[s] ? STOPS[s].bn : s;
      var cls = 'bus-station';
      if (state.stop && s === state.stop) cls += ' hit';
      else if (idx === 0 || idx === t.stops.length - 1) cls += ' ep';
      return '<span class="' + cls + '">' +
        '<i class="bus-dot" aria-hidden="true"></i>' +
        '<b>' + esc(label) + '</b>' +
      '</span>';
    }).join('');

    return '<article class="bus-card' + (isNext ? ' is-next' : '') + (isPast ? ' is-past' : '') + (isPinned ? ' is-pinned' : '') + '">' +
      '<header class="bus-card-hd">' +
        '<div class="bus-card-timecol">' +
          '<div class="bus-card-time">' +
            esc(state.stop ? minsToTimeStr(stopEta) : t.timeLabel) +
            (state.stop ? '<span class="bus-card-orig">ছাড়ে ' + esc(t.timeLabel) + '</span>' : '') +
          '</div>' +
          '<div class="bus-card-sub">' + esc(t.timeBn) + (t.campusLeaveNote ? ' · ' + esc(t.campusLeaveNote) : '') + '</div>' +
        '</div>' +
        '<div class="bus-card-hd-right">' +
          '<div class="bus-card-route-title' + (t.tag ? ' special' : '') + '">' + esc(dirTag) + '</div>' +
          '<div class="bus-card-hd-actions">' +
            statusHtml +
            '<button type="button" class="bus-star-btn" data-bus-pin="' + esc(t.id) + '" aria-pressed="' + isPinned + '" title="পছন্দের রুটে পিন করুন">' + SVG_PIN + '</button>' +
          '</div>' +
        '</div>' +
      '</header>' +

      '<div class="bus-metro-line">' + routeTrack + '</div>' +

      '<footer class="bus-card-foot">' +
        '<div class="bus-card-meta">' +
          '<span class="bus-meta-bus">' + SVG_BUS + ' ' + esc(t.bus) + '</span>' +
          '<span class="bus-meta-drv">' + esc(t.driver) + '</span>' +
        '</div>' +
        '<button type="button" class="bus-icon-btn" data-bus-share="' + esc(t.id) + '" title="শেয়ার করুন">' + SVG_SHARE + '</button>' +
      '</footer>' +
    '</article>';
  }

  function renderTableRows(list, clock, nextToMins, nextFromMins) {
    return '<div class="bus-table-wrap"><table class="bus-table">' +
      '<thead><tr>' +
        '<th>সময়' + (state.stop ? ' (আপনার স্টপেজ)' : '') + '</th>' +
        '<th>রুট / গন্তব্য</th>' +
        '<th>গাড়ি ও ড্রাইভার</th>' +
        '<th style="text-align:right">অ্যাকশন</th>' +
      '</tr></thead>' +
      '<tbody>' +
        list.map(function (t) {
          var stopEta = state.stop ? stopEtaForTrip(t, state.stop) : t.mins;
          var isNext = (t.dir === 'to-campus' && nextToMins === stopEta) || (t.dir === 'from-campus' && nextFromMins === stopEta);
          var isPast = stopEta < clock.mins - 5;
          var routeHtml = t.stops.map(function (s) {
            var bn = STOPS[s] ? STOPS[s].bn : s;
            return s === state.stop ? '<b class="bus-tbl-hit">' + esc(bn) + '</b>' : esc(bn);
          }).join(' → ');

          return '<tr class="' + (isNext ? 'is-next' : '') + (isPast ? ' is-past' : '') + '">' +
            '<td class="bus-tbl-time">' +
              '<b>' + esc(state.stop ? minsToTimeStr(stopEta) : t.timeLabel) + '</b>' +
              '<small>' + esc(state.stop ? 'ছাড়ে ' + t.timeLabel : t.timeBn) + '</small>' +
            '</td>' +
            '<td>' +
              (t.tag ? '<span class="bus-tbl-tag">' + esc(t.tag) + '</span> ' : '') +
              '<span class="bus-tbl-route">' + routeHtml + '</span>' +
            '</td>' +
            '<td class="bus-tbl-bus">' +
              '<div>' + esc(t.bus) + '</div>' +
              '<small>' + esc(t.driver) + '</small>' +
            '</td>' +
            '<td class="bus-tbl-acts">' +
              '<button type="button" class="bus-icon-btn" data-bus-share="' + esc(t.id) + '" title="শেয়ার করুন">' + SVG_SHARE + '</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
      '</tbody>' +
    '</table></div>';
  }

  function render() {
    var mount = document.getElementById('busMount');
    if (!mount) return;
    var clock = nowSylhetInfo();

    var nextTo = nextTripFor('to-campus', state.stop, clock.mins);
    var nextFrom = nextTripFor('from-campus', state.stop, clock.mins);
    var nextToMins = nextTo && !nextTo.tomorrow ? nextTo.etaMins : -1;
    var nextFromMins = nextFrom && !nextFrom.tomorrow ? nextFrom.etaMins : -1;

    var pinnedTrips = state.pins.map(function (id) {
      return TRIPS.find(function (t) { return t.id === id; });
    }).filter(Boolean);

    var pinnedSectionHtml = pinnedTrips.length
      ? '<section class="bus-wave bus-pinned-sec">' +
          '<div class="bus-wave-hd">' +
            '<div class="bus-wave-title"><h3>পছন্দের পিন করা রুট</h3><span>' + bnNum(pinnedTrips.length) + 'টি রুট</span></div>' +
          '</div>' +
          (state.viewMode === 'table'
            ? renderTableRows(pinnedTrips, clock, nextToMins, nextFromMins)
            : '<div class="bus-grid">' + pinnedTrips.map(function (t) { return renderMetroCard(t, clock, nextToMins, nextFromMins); }).join('') + '</div>') +
        '</section>'
      : '';

    var filtered = TRIPS.filter(function (t) {
      if (state.dir !== 'all' && t.dir !== state.dir) return false;
      if (state.slot !== 'all' && t.slotKey !== state.slot) return false;
      if (!tripMatchesStop(t, state.stop)) return false;
      if (!tripMatchesQuery(t, state.query)) return false;
      return true;
    });

    var groupedHtml = WAVE_ORDER.map(function (wKey) {
      var list = filtered.filter(function (t) { return t.slotKey === wKey; });
      if (!list.length) return '';
      var meta = WAVE_LABELS[wKey];
      var waveMax = Math.max.apply(null, list.map(function (t) { return t.mins; }));
      var waveMin = Math.min.apply(null, list.map(function (t) { return t.mins; }));
      var waveStatus = '';
      var isSoon = false;
      if (clock.mins <= waveMax && clock.mins >= waveMin - 45) {
        waveStatus = clock.mins < waveMin ? formatDiffBn(waveMin - clock.mins) : 'চলমান সময়সূচি';
        isSoon = true;
      } else if (clock.mins > waveMax) {
        waveStatus = 'আজকের ট্রিপ সম্পন্ন';
      } else {
        waveStatus = bnNum(list.length) + 'টি ট্রিপ';
      }

      return '<section class="bus-wave">' +
        '<div class="bus-wave-hd">' +
          '<div class="bus-wave-title"><h3>' + esc(meta.title) + '</h3><span>' + esc(meta.sub) + '</span></div>' +
          '<div class="bus-wave-status' + (isSoon ? ' soon' : '') + '">' + esc(waveStatus) + '</div>' +
        '</div>' +
        (state.viewMode === 'table'
          ? renderTableRows(list, clock, nextToMins, nextFromMins)
          : '<div class="bus-grid">' + list.map(function (t) { return renderMetroCard(t, clock, nextToMins, nextFromMins); }).join('') + '</div>') +
      '</section>';
    }).filter(Boolean).join('');

    if (!groupedHtml) {
      groupedHtml = '<div class="bus-empty">নির্বাচিত ফিল্টারে কোনো বাস ট্রিপ পাওয়া যায়নি। রিসেট করে আবার দেখুন।</div>';
    }

    var searchInput = document.getElementById('busSearchIn');
    var hadFocus = document.activeElement === searchInput;
    var selStart = hadFocus ? searchInput.selectionStart : 0;
    var stopMeta = state.stop && STOPS[state.stop];

    mount.innerHTML =
      '<div class="bus-shell">' +
        renderAdminNotice() +

        '<div class="bus-hero">' +
          '<div class="bus-console">' +
            '<div class="bus-console-top">' +
              '<span class="bus-console-kicker">' + SVG_BUS + ' SUST TRANSIT · STUDENT ONLY</span>' +
              '<span class="bus-console-day">' + esc(clock.dayBn) + '</span>' +
            '</div>' +
            '<div class="bus-console-clock">' + esc(clock.timeStr) + '</div>' +
            '<div class="bus-console-note' + (clock.isWeekend ? ' holiday' : '') + '">' +
              (clock.isWeekend
                ? 'সাপ্তাহিক ছুটি — ছুটির দিনে সীমিত বাস চলাচল করে।'
                : 'স্টাফ-স্পেশাল ট্রিপ বাদ দিয়ে শিক্ষার্থীদের অনুমোদিত সব রুট।') +
            '</div>' +
            '<div class="bus-console-stop">' +
              '<label class="bus-console-lbl" for="busStopSel">আমার এলাকা / স্টপেজ</label>' +
              '<select class="fld bus-console-sel" id="busStopSel">' +
                '<option value="">সব স্টপেজ (সকল রুট)</option>' +
                STOP_OPTIONS.map(function (s) {
                  return '<option value="' + esc(s) + '"' + (state.stop === s ? ' selected' : '') + '>' + esc(STOPS[s].bn) + ' (' + esc(STOPS[s].en) + ')</option>';
                }).join('') +
              '</select>' +
              (stopMeta ? '<small class="bus-console-lm">' + esc(stopMeta.landmark) + '</small>' : '') +
            '</div>' +
            '<div class="bus-console-actions">' +
              '<button type="button" class="bus-console-btn" id="busSaveCardBtn">' + SVG_DL + ' <span>অফলাইন কার্ড সেভ</span></button>' +
              '<button type="button" class="bus-console-btn" id="busNightBtn">' + (state.slot === 'evening' ? 'সব সময় দেখুন' : 'রাত ৭:১০ / ৮:১০ লাইব্রেরী') + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="bus-departures">' +
            renderDepartureCard('পরবর্তী বাস · শহর → ক্যাম্পাস', 'to-campus', clock) +
            renderDepartureCard('পরবর্তী বাস · ক্যাম্পাস → শহর', 'from-campus', clock) +
          '</div>' +
        '</div>' +

        '<div class="bus-toolbar">' +
          '<div class="bus-seg" role="tablist" aria-label="যাত্রার দিক">' +
            '<button type="button" role="tab" data-bus-dir="all" aria-selected="' + (state.dir === 'all') + '">সব ট্রিপ (' + bnNum(TRIPS.length) + ')</button>' +
            '<button type="button" role="tab" data-bus-dir="to-campus" aria-selected="' + (state.dir === 'to-campus') + '">শহর → ক্যাম্পাস</button>' +
            '<button type="button" role="tab" data-bus-dir="from-campus" aria-selected="' + (state.dir === 'from-campus') + '">ক্যাম্পাস → শহর</button>' +
          '</div>' +

          '<div class="bus-toolbar-right">' +
            '<select class="fld bus-slot-sel" id="busSlotSel" aria-label="সময় ফিল্টার">' +
              [['all', 'সব সময়সূচি'], ['morning', 'সকাল (৮:২৫ – ৯:৩৫)'], ['noon', 'দুপুর ১:১০ PM'], ['afternoon', 'বিকাল ৪:২০ PM'], ['late-afternoon', 'বিকাল ৫:১০ / ৫:৪০'], ['evening', 'রাত ৭:১০ / ৮:১০']].map(function (s) {
                return '<option value="' + s[0] + '"' + (state.slot === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
              }).join('') +
            '</select>' +
            '<input class="fld bus-search-in" id="busSearchIn" type="search" value="' + esc(state.query) + '" placeholder="এলাকা, ড্রাইভার বা বাস খুঁজুন…">' +
            '<div class="bus-seg bus-view-seg" role="group" aria-label="ভিউ মোড">' +
              '<button type="button" data-bus-view="cards" aria-pressed="' + (state.viewMode === 'cards') + '">কার্ড</button>' +
              '<button type="button" data-bus-view="table" aria-pressed="' + (state.viewMode === 'table') + '">টেবিল</button>' +
            '</div>' +
            (state.dir !== 'all' || state.slot !== 'all' || state.stop || state.query
              ? '<button type="button" class="btn ghost sm" id="busResetBtn">রিসেট</button>'
              : '') +
          '</div>' +
        '</div>' +

        pinnedSectionHtml +
        '<div class="bus-waves">' + groupedHtml + '</div>' +

        '<div class="bus-notes">' +
          '<h4>পরিবহন দপ্তরের জরুরি তথ্য (কার্যকর: ১১/০৬/২০২৬)</h4>' +
          '<ul>' +
            '<li>বিকাল ৫:১০-এ ক্যাম্পাস থেকে জিন্দাবাজারগামী ট্রিপ এবং বিকাল ৫:৪০-এ পর্যায়ক্রমে ২টি বাস চৌহাট্টা থেকে ক্যাম্পাসে আসে।</li>' +
            '<li>রাত ৮:১০-এর ২টি লাইব্রেরী ট্রিপ: ক্যাম্পাস – আম্বরখানা – চৌহাট্টা – রিকাবীবাজার – সুবিদবাজার – ক্যাম্পাস।</li>' +
            '<li>স্টাফ-স্পেশাল ট্রিপগুলোতে শিক্ষার্থীদের ওঠা নিষেধ থাকায় সেগুলো তালিকা থেকে বাদ দেওয়া হয়েছে।</li>' +
          '</ul>' +
        '</div>' +
      '</div>';

    if (hadFocus) {
      var nextIn = document.getElementById('busSearchIn');
      if (nextIn) {
        nextIn.focus();
        try { nextIn.setSelectionRange(selStart, selStart); } catch (_) {}
      }
    }
  }

  function bind() {
    var mount = document.getElementById('busMount');
    if (!mount || mount.dataset.bound) return;
    mount.dataset.bound = '1';

    mount.addEventListener('click', function (e) {
      var dBtn = e.target.closest('[data-bus-dir]');
      if (dBtn) {
        state.dir = dBtn.dataset.busDir;
        render();
        return;
      }
      var vBtn = e.target.closest('[data-bus-view]');
      if (vBtn) {
        state.viewMode = vBtn.dataset.busView === 'table' ? 'table' : 'cards';
        saveJson(VIEW_KEY, state.viewMode);
        render();
        return;
      }
      var pinBtn = e.target.closest('[data-bus-pin]');
      if (pinBtn) {
        var id = pinBtn.dataset.busPin;
        var idx = state.pins.indexOf(id);
        if (idx !== -1) state.pins.splice(idx, 1);
        else {
          if (state.pins.length >= 3) state.pins.shift();
          state.pins.push(id);
        }
        saveJson(PIN_KEY, state.pins);
        render();
        return;
      }
      var sBtn = e.target.closest('[data-bus-share]');
      if (sBtn) {
        shareTrip(sBtn.dataset.busShare);
        return;
      }
      if (e.target.closest('#busSaveCardBtn')) {
        downloadScheduleCard();
        return;
      }
      if (e.target.closest('#busNightBtn')) {
        state.slot = state.slot === 'evening' ? 'all' : 'evening';
        render();
        return;
      }
      if (e.target.closest('#busResetBtn')) {
        state.dir = 'all';
        state.slot = 'all';
        state.stop = '';
        state.query = '';
        saveStop('');
        render();
      }
    });

    mount.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'busStopSel') {
        state.stop = e.target.value;
        saveStop(state.stop);
        render();
      } else if (e.target && e.target.id === 'busSlotSel') {
        state.slot = e.target.value;
        render();
      }
    });

    mount.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'busSearchIn') {
        state.query = e.target.value;
        render();
      }
    });

    window.addEventListener('geb:bus-live-updated', fetchBusNotice);

    setInterval(function () {
      var sec = document.getElementById('bus');
      if (sec && !sec.hidden) render();
    }, 30000);
  }

  bind();
  render();
  fetchBusNotice();
  window.GEBReady = window.GEBReady || [];
  window.GEBReady.push(function () {
    bind();
    render();
    fetchBusNotice();
  });
})();
