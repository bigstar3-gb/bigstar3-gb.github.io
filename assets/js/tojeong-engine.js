/* 국단비 토정비결 계산 엔진 (tojeong-engine.js)
 *
 * 작괘법 (한국민족문화대백과사전 '토정비결' 항목)
 *   상괘 = (세는나이 + 당년 태세수) ÷ 8 의 나머지   (0이면 8)
 *   중괘 = (당년 생월 날수 30/29 + 당년 생월 월건수) ÷ 6 의 나머지 (0이면 6)
 *   하괘 = (음력 생일 + 당년 생일 일진수) ÷ 3 의 나머지 (0이면 3)
 *
 * 숫자표 (badukworld·chunun·manbokga 세 곳 대조, 2026-12-16)
 *   선천수: 甲己子午 9, 乙庚丑未 8, 丙辛寅申 7, 丁壬卯酉 6, 戊癸辰戌 5, 巳亥 4
 *   중천수: 甲己辰戌丑未 11, 乙庚申酉 10, 丙辛亥子 9, 丁壬寅卯 8, 戊癸巳午 7
 *   태세수 = 중천(간) + 중천(지) / 월건수 = 선천(간) + 선천(지) / 일진수 = 선천(간) + 중천(지)
 *
 * 관례: 윤달생은 평달로, 당년 생월이 작은달인데 생일이 30일이면 29일로 봄.
 * 음력 자료: korean-lunar-calendar (MIT, 한국천문연구원 기준, 2050년까지)
 */
(function (root) {
  'use strict';

  var SUN = { '甲':9,'己':9,'乙':8,'庚':8,'丙':7,'辛':7,'丁':6,'壬':6,'戊':5,'癸':5,
              '子':9,'午':9,'丑':8,'未':8,'寅':7,'申':7,'卯':6,'酉':6,'辰':5,'戌':5,'巳':4,'亥':4 };
  var JUNG = { '甲':11,'己':11,'乙':10,'庚':10,'丙':9,'辛':9,'丁':8,'壬':8,'戊':7,'癸':7,
               '辰':11,'戌':11,'丑':11,'未':11,'申':10,'酉':10,'亥':9,'子':9,'寅':8,'卯':8,'巳':7,'午':7 };

  var KLC = root.KoreanLunarCalendar;
  if (!KLC && typeof require === 'function') KLC = require('./korean-lunar-calendar.min.js');

  function strip(s) { return String(s).replace(/[年月日]/g, ''); }
  function rem(n, d) { return (n % d) || d; }

  // 양력 → 음력 { year, month, day, leap }
  function solarToLunar(y, m, d) {
    var c = new KLC();
    if (!c.setSolarDate(y, m, d)) return null;
    var l = c.getLunarCalendar();
    return { year: l.year, month: l.month, day: l.day, leap: !!l.intercalation };
  }

  // 음력 날짜가 있는 날인지 (윤달 포함)
  function isValidLunar(y, m, d, leap) {
    return new KLC().setLunarDate(y, m, d, !!leap);
  }

  // 그해 음력 달의 날수 (30 큰달 / 29 작은달)
  function monthDays(y, m) {
    return new KLC().getLunarMonthDays(y, m, false);
  }

  // 그해 음력 날짜의 연·월·일 간지
  function ganji(y, m, d) {
    var c = new KLC();
    if (!c.setLunarDate(y, m, d, false)) return null;
    var g = c.getChineseGapja();
    return { year: strip(g.year), month: strip(g.month), day: strip(g.day) };
  }

  /* birth: { year, month, day } 음력 (윤달이면 평달로 봄)
   * year : 운세를 보는 해 (예: 2027)                                  */
  function tojeong(birth, year) {
    var age = year - birth.year + 1;              // 세는나이 (음력 출생년 기준)
    if (age < 1) return { error: '보는 해가 태어난 해보다 앞섭니다.' };
    var days = monthDays(year, birth.month);
    var day = Math.min(birth.day, days);          // 작은달이면 30일 → 29일
    var g = ganji(year, birth.month, day);
    if (!g) return { error: year + '년 음력 자료가 없습니다.' };
    var taese = JUNG[g.year[0]] + JUNG[g.year[1]];
    var wolgeon = SUN[g.month[0]] + SUN[g.month[1]];
    var iljin = SUN[g.day[0]] + JUNG[g.day[1]];
    var sang = rem(age + taese, 8);
    var jung = rem(days + wolgeon, 6);
    var ha = rem(day + iljin, 3);
    return {
      code: '' + sang + jung + ha, sang: sang, jung: jung, ha: ha,
      age: age, monthDays: days, day: day, dayClamped: day !== birth.day,
      taese: { ganji: g.year, value: taese },
      wolgeon: { ganji: g.month, value: wolgeon },
      iljin: { ganji: g.day, value: iljin }
    };
  }

  // 그해 간지 이름 (예: 2027 → 丁未)
  function yearGanji(year) { var g = ganji(year, 1, 1); return g ? g.year : ''; }

  var api = { tojeong: tojeong, solarToLunar: solarToLunar, isValidLunar: isValidLunar,
              monthDays: monthDays, yearGanji: yearGanji };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Tojeong = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
