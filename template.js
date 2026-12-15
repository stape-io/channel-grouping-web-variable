const decodeUriComponent = require('decodeUriComponent');
const getCookieValues = require('getCookieValues');
const getReferrerUrl = require('getReferrerUrl');
const getType = require('getType');
const getUrl = require('getUrl');
const makeString = require('makeString');
const Object = require('Object');
const parseUrl = require('parseUrl');

// --- core start ---

const CLICK_ID_PARAMS = ['gclid', 'gbraid', 'wbraid', 'dclid', 'fbclid', 'ttclid', 'msclkid', 'li_fat_id', 'twclid', 'ScCid', 'epik', 'rdt_cid'];
// epik is left out: it has been reported on organic Pinterest pins (checked 2026-12-14).
const CLICK_ID_INFERENCE = {
  gclid: { source: 'google', medium: 'cpc' },
  gbraid: { source: 'google', medium: 'cpc' },
  wbraid: { source: 'google', medium: 'cpc' },
  dclid: { source: 'google', medium: 'display' },
  fbclid: { source: 'facebook', medium: 'cpc' },
  ttclid: { source: 'tiktok', medium: 'cpc' },
  msclkid: { source: 'bing', medium: 'cpc' },
  li_fat_id: { source: 'linkedin', medium: 'cpc' },
  twclid: { source: 'twitter', medium: 'cpc' },
  ScCid: { source: 'snapchat', medium: 'cpc' },
  rdt_cid: { source: 'reddit', medium: 'cpc' }
};
// GA4 default channel group regular expressions (support.google.com/analytics/answer/9756891).
const PAID_MEDIUM_REGEX = '^(.*cp.*|ppc|retargeting|paid.*)$';
const SHOP_CAMPAIGN_REGEX = '^(.*(([^a-df-z]|^)shop|shopping).*)$';
const VIDEO_MEDIUM_REGEX = '^(.*video.*)$';
const DISPLAY_MEDIUMS = ['display', 'banner', 'expandable', 'interstitial', 'cpm'];
const SOCIAL_MEDIUMS = ['social', 'social-network', 'social-media', 'sm', 'social network', 'social media'];
const REFERRAL_MEDIUMS = ['referral', 'app', 'link'];
const EMAIL_VALUES = ['email', 'e-mail', 'e_mail', 'e mail'];
const DEFAULT_SEARCH_ENGINE_EXPRESSION =
  '(.*google\\..*)|(duckduckgo\\.com)|(.*bing\\.com)|(baidu\\..*)|(yandex\\..*)';

// --- source lists start ---
// GA4 default channel group source categories, from Google's list of sources and categories
// (support.google.com/analytics/answer/9756891).
const GA4_SEARCH_SOURCES =
  '360.cn,alice,aol,ar.search.yahoo.com,ask,at.search.yahoo.com,au.search.yahoo.com,auone,avg,babylon,baidu,biglobe,biglobe.co.jp,biglobe.ne.jp,bing,br.search.yahoo.com,ca.search.yahoo.com,centrum.cz,ch.search.yahoo.com,cl.search.yahoo.com,cn.bing.com,cnn,co.search.yahoo.com,comcast,conduit,daum,daum.net,de.search.yahoo.com,dk.search.yahoo.com,dogpile,dogpile.com,duckduckgo,ecosia.org,email.seznam.cz,eniro,es.search.yahoo.com,espanol.search.yahoo.com,exalead.com,excite.com,fi.search.yahoo.com,firmy.cz,fr.search.yahoo.com,globo,go.mail.ru,google,google-play,hk.search.yahoo.com,id.search.yahoo.com,in.search.yahoo.com,incredimail,it.search.yahoo.com,kvasir,lens.google.com,lite.qwant.com,lycos,m.baidu.com,m.naver.com,m.search.naver.com,m.sogou.com,mail.rambler.ru,mail.yandex.ru,malaysia.search.yahoo.com,msn,msn.com,mx.search.yahoo.com,najdi,naver,naver.com,news.google.com,nl.search.yahoo.com,no.search.yahoo.com,ntp.msn.com,nz.search.yahoo.com,onet,onet.pl,pe.search.yahoo.com,ph.search.yahoo.com,pl.search.yahoo.com,play.google.com,qwant,qwant.com,rakuten,rakuten.co.jp,rambler,rambler.ru,se.search.yahoo.com,search-results,search.aol.co.uk,search.aol.com,search.google.com,search.smt.docomo.ne.jp,search.ukr.net,secureurl.ukr.net,seznam,seznam.cz,sg.search.yahoo.com,so.com,sogou,sogou.com,sp-web.search.auone.jp,startsiden,startsiden.no,suche.aol.de,terra,th.search.yahoo.com,tr.search.yahoo.com,tut.by,tw.search.yahoo.com,uk.search.yahoo.com,ukr,us.search.yahoo.com,virgilio,vn.search.yahoo.com,wap.sogou.com,webmaster.yandex.ru,websearch.rakuten.co.jp,yahoo,yahoo.co.jp,yahoo.com,yandex,yandex.by,yandex.com,yandex.com.tr,yandex.fr,yandex.kz,yandex.ru,yandex.ua,yandex.uz,zen.yandex.ru';
const GA4_SOCIAL_SOURCES =
  '43things,43things.com,51.com,5ch.net,hatena,imageshack,academia.edu,activerain,activerain.com,activeworlds,activeworlds.com,addthis,addthis.com,airg.ca,allnurses.com,allrecipes.com,alumniclass,alumniclass.com,ameba.jp,ameblo.jp,americantowns,americantowns.com,amp.reddit.com,ancestry.com,anobii,anobii.com,answerbag,answerbag.com,answers.yahoo.com,aolanswers,aolanswers.com,apps.facebook.com,ar.pinterest.com,artstation.com,askubuntu,askubuntu.com,asmallworld.com,athlinks,athlinks.com,away.vk.com,awe.sm,b.hatena.ne.jp,baby-gaga,baby-gaga.com,babyblog.ru,badoo,badoo.com,bebo,bebo.com,beforeitsnews,beforeitsnews.com,bharatstudent,bharatstudent.com,biip.no,biswap.org,bit.ly,blackcareernetwork.com,blackplanet,blackplanet.com,blip.fm,blog.com,blog.feedspot.com,blog.goo.ne.jp,blog.naver.com,blog.yahoo.co.jp,blogg.no,bloggang.com,blogger,blogger.com,blogher,blogher.com,bloglines,bloglines.com,blogs.com,blogsome,blogsome.com,blogspot,blogspot.com,blogster,blogster.com,blurtit,blurtit.com,bookmarks.yahoo.co.jp,bookmarks.yahoo.com,br.pinterest.com,brightkite,brightkite.com,brizzly,brizzly.com,business.facebook.com,buzzfeed,buzzfeed.com,buzznet,buzznet.com,cafe.naver.com,cafemom,cafemom.com,camospace,camospace.com,canalblog.com,care.com,care2,care2.com,caringbridge.org,catster,catster.com,cbnt.io,cellufun,cellufun.com,centerblog.net,chat.zalo.me,chegg.com,chicagonow,chicagonow.com,chiebukuro.yahoo.co.jp,classmates,classmates.com,classquest,classquest.com,co.pinterest.com,cocolog-nifty,cocolog-nifty.com,copainsdavant.linternaute.com,couchsurfing.org,cozycot,cozycot.com,cross.tv,crunchyroll,crunchyroll.com,cyworld,cyworld.com,cz.pinterest.com,d.hatena.ne.jp,dailystrength.org,deluxe.com,deviantart,deviantart.com,dianping,dianping.com,digg,digg.com,diigo,diigo.com,discover.hubpages.com,disqus,disqus.com,dogster,dogster.com,dol2day,dol2day.com,doostang,doostang.com,dopplr,dopplr.com,douban,douban.com,draft.blogger.com,draugiem.lv,drugs-forum,drugs-forum.com,dzone,dzone.com,edublogs.org,elftown,elftown.com,epicurious.com,everforo.com,exblog.jp,extole,extole.com,facebook,facebook.com,faceparty,faceparty.com,fandom.com,fanpop,fanpop.com,fark,fark.com,fb,fb.me,fc2,fc2.com,feedspot,feministing,feministing.com,filmaffinity,filmaffinity.com,flickr,flickr.com,flipboard,flipboard.com,folkdirect,folkdirect.com,foodservice,foodservice.com,forums.androidcentral.com,forums.crackberry.com,forums.imore.com,forums.nexopia.com,forums.webosnation.com,forums.wpcentral.com,fotki,fotki.com,fotolog,fotolog.com,foursquare,foursquare.com,free.facebook.com,friendfeed,friendfeed.com,fruehstueckstreff.org,fubar,fubar.com,gaiaonline,gaiaonline.com,gamerdna,gamerdna.com,gather.com,geni.com,getpocket.com,glassboard,glassboard.com,glassdoor,glassdoor.com,godtube,godtube.com,goldenline.pl,goldstar,goldstar.com,goo.gl,gooblog,goodreads,goodreads.com,google+,googlegroups.com,googleplus,govloop,govloop.com,gowalla,gowalla.com,gree.jp,groups.google.com,gulli.com,gutefrage.net,habbo,habbo.com,hi5,hi5.com,hootsuite,hootsuite.com,houzz,houzz.com,hoverspot,hoverspot.com,hr.com,hu.pinterest.com,hubculture,hubculture.com,hubpages.com,hyves.net,hyves.nl,ibibo,ibibo.com,id.pinterest.com,identi.ca,ig,imageshack.com,imageshack.us,imvu,imvu.com,in.pinterest.com,insanejournal,insanejournal.com,instagram,instagram.com,instapaper,instapaper.com,internations.org,interpals.net,intherooms,intherooms.com,irc-galleria.net,is.gd,italki,italki.com,jammerdirect,jammerdirect.com,jappy.com,jappy.de,kaboodle.com,kakao,kakao.com,kakaocorp.com,kaneva,kaneva.com,kin.naver.com,l.facebook.com,l.instagram.com,l.messenger.com,last.fm,librarything,librarything.com,lifestream.aol.com,line,line.me,linkedin,linkedin.com,listal,listal.com,listography,listography.com,livedoor.com,livedoorblog,livejournal,livejournal.com,lm.facebook.com,lnkd.in,m.blog.naver.com,m.cafe.naver.com,m.facebook.com,m.kin.naver.com,m.vk.com,m.yelp.com,mbga.jp,medium.com,meetin.org,meetup,meetup.com,meinvz.net,meneame.net,menuism.com,messages.google.com,messages.yahoo.co.jp,messenger,messenger.com,mix.com,mixi.jp,mobile.facebook.com,mocospace,mocospace.com,mouthshut,mouthshut.com,movabletype,movabletype.com,mubi,mubi.com,my.opera.com,myanimelist.net,myheritage,myheritage.com,mylife,mylife.com,mymodernmet,mymodernmet.com,myspace,myspace.com,netvibes,netvibes.com,news.ycombinator.com,newsshowcase,nexopia,ngopost.org,niconico,nicovideo.jp,nightlifelink,nightlifelink.com,ning,ning.com,nl.pinterest.com,odnoklassniki.ru,odnoklassniki.ua,okwave.jp,old.reddit.com,oneworldgroup.org,onstartups,onstartups.com,opendiary,opendiary.com,oshiete.goo.ne.jp,out.reddit.com,over-blog.com,overblog.com,paper.li,partyflock.nl,photobucket,photobucket.com,pinboard,pinboard.in,pingsta,pingsta.com,pinterest,pinterest.at,pinterest.ca,pinterest.ch,pinterest.cl,pinterest.co.kr,pinterest.co.uk,pinterest.com,pinterest.com.au,pinterest.com.mx,pinterest.de,pinterest.es,pinterest.fr,pinterest.it,pinterest.jp,pinterest.nz,pinterest.ph,pinterest.pt,pinterest.ru,pinterest.se,pixiv.net,pl.pinterest.com,playahead.se,plurk,plurk.com,plus.google.com,plus.url.google.com,pocket.co,posterous,posterous.com,pro.homeadvisor.com,pulse.yahoo.com,qapacity,qapacity.com,quechup,quechup.com,quora,quora.com,qzone.qq.com,ravelry,ravelry.com,reddit,reddit.com,redux,redux.com,renren,renren.com,researchgate.net,reunion,reunion.com,reverbnation,reverbnation.com,rtl.de,ryze,ryze.com,salespider,salespider.com,scoop.it,screenrant,screenrant.com,scribd,scribd.com,scvngr,scvngr.com,secondlife,secondlife.com,serverfault,serverfault.com,shareit,sharethis,sharethis.com,shvoong.com,sites.google.com,skype,skyrock,skyrock.com,slashdot.org,slideshare.net,smartnews.com,snapchat,snapchat.com,social,sociallife.com.br,socialvibe,socialvibe.com,spaces.live.com,spoke,spoke.com,spruz,spruz.com,ssense.com,stackapps,stackapps.com,stackexchange,stackexchange.com,stackoverflow,stackoverflow.com,stardoll.com,stickam,stickam.com,studivz.net,suomi24.fi,superuser,superuser.com,sweeva,sweeva.com,t.co,t.me,tagged,tagged.com,taggedmail,taggedmail.com,talkbiznow,talkbiznow.com,taringa.net,techmeme,techmeme.com,tencent,tencent.com,tiktok,tiktok.com,tinyurl,tinyurl.com,toolbox,toolbox.com,touch.facebook.com,tr.pinterest.com,travellerspoint,travellerspoint.com,tripadvisor,tripadvisor.com,trombi,trombi.com,trustpilot,tudou,tudou.com,tuenti,tuenti.com,tumblr,tumblr.com,tweetdeck,tweetdeck.com,twitter,twitter.com,twoo.com,typepad,typepad.com,unblog.fr,urbanspoon.com,ushareit.com,ushi.cn,vampirefreaks,vampirefreaks.com,vampirerave,vampirerave.com,vg.no,video.ibm.com,vk.com,vkontakte.ru,wakoopa,wakoopa.com,wattpad,wattpad.com,web.facebook.com,web.skype.com,webshots,webshots.com,wechat,wechat.com,weebly,weebly.com,weibo,weibo.com,wer-weiss-was.de,weread,weread.com,whatsapp,whatsapp.com,wiki.answers.com,wikihow.com,wikitravel.org,woot.com,wordpress,wordpress.com,wordpress.org,xanga,xanga.com,xing,xing.com,yahoo-mbga.jp,yammer,yammer.com,yelp,yelp.co.uk,yelp.com,youroom.in,za.pinterest.com,zalo,zoo.gr,zooppa,zooppa.com';
const GA4_VIDEO_SOURCES =
  'blog.twitch.tv,crackle,crackle.com,curiositystream,curiositystream.com,d.tube,dailymotion,dailymotion.com,dashboard.twitch.tv,disneyplus,disneyplus.com,fast.wistia.net,help.hulu.com,help.netflix.com,hulu,hulu.com,id.twitch.tv,iq.com,iqiyi,iqiyi.com,jobs.netflix.com,justin.tv,m.twitch.tv,m.youtube.com,music.youtube.com,netflix,netflix.com,player.twitch.tv,player.vimeo.com,ted,ted.com,twitch,twitch.tv,utreon,utreon.com,veoh,veoh.com,viadeo.journaldunet.com,vimeo,vimeo.com,wistia,wistia.com,youku,youku.com,youtube,youtube.com';
const GA4_SHOPPING_SOURCES =
  'google shopping,igshopping,aax-us-east.amazon-adsystem.com,aax.amazon-adsystem.com,alibaba,alibaba.com,amazon,amazon.co.uk,amazon.com,apps.shopify.com,checkout.shopify.com,checkout.stripe.com,cr.shopping.naver.com,cr2.shopping.naver.com,ebay,ebay.co.uk,ebay.com,ebay.com.au,ebay.de,etsy,etsy.com,m.alibaba.com,m.shopping.naver.com,mercadolibre,mercadolibre.com,mercadolibre.com.ar,mercadolibre.com.mx,message.alibaba.com,msearch.shopping.naver.com,nl.shopping.net,no.shopping.net,offer.alibaba.com,one.walmart.com,order.shopping.yahoo.co.jp,partners.shopify.com,s3.amazonaws.com,se.shopping.net,shop.app,shopify,shopify.com,shopping.naver.com,shopping.yahoo.co.jp,shopping.yahoo.com,shopzilla,shopzilla.com,simplycodes.com,store.shopping.yahoo.co.jp,stripe,stripe.com,uk.shopping.net,walmart,walmart.com';
// Stape additions, not in Google's list.
const STAPE_EXTRA_SOCIAL_SOURCES =
  'x.com,threads.net,bsky.app';
const STAPE_AI_ASSISTANT_SOURCES =
  'chatgpt.com,perplexity.ai,gemini.google.com,copilot.microsoft.com,claude.ai';
// --- source lists end ---

const DEFAULT_SOURCE_ALIASES = [
  { matchType: 'equals', value: 'google ads', cleanSource: 'google' },
  { matchType: 'equals', value: 'googleads', cleanSource: 'google' },
  { matchType: 'equals', value: 'adwords', cleanSource: 'google' },
  { matchType: 'equals', value: 'fb', cleanSource: 'facebook' },
  { matchType: 'equals', value: 'ig', cleanSource: 'instagram' }
];

function buildConfig() {
  return {
    aliases: getType(data.sourceAliases) === 'array' ? data.sourceAliases : DEFAULT_SOURCE_ALIASES,
    categories: buildCategoryMap(),
    clickIdInference: data.clickIdInference !== false,
    inferFromFbclid: data.inferFromFbclid === true,
    useDefaultRules: data.useDefaultRules !== false,
    searchEngineExpression:
      data.searchEngineExpression === undefined ? DEFAULT_SEARCH_ENGINE_EXPRESSION : data.searchEngineExpression,
    ownDomains: getType(data.ownDomains) === 'array' ? data.ownDomains : [],
    excludeReferrerExpression: data.excludeReferrerExpression || '',
    customRules: getType(data.customRules) === 'array' ? data.customRules : [],
    directLabel: data.directLabel || 'Direct',
    unassignedLabel: data.unassignedLabel || 'Unassigned'
  };
}

function normalize(value) {
  if (value === undefined || value === null) return '';
  return makeString(value).trim().toLowerCase();
}

function splitList(value) {
  return makeString(value || '')
    .split(',')
    .map((item) => normalize(item))
    .filter((item) => !!item);
}

function buildCategoryMap() {
  const categories = {};
  const add = (list, category) =>
    list.forEach((source) => {
      categories[source] = category;
    });
  add(splitList(GA4_SEARCH_SOURCES), 'search');
  add(splitList(GA4_SOCIAL_SOURCES), 'social');
  add(splitList(GA4_VIDEO_SOURCES), 'video');
  add(splitList(GA4_SHOPPING_SOURCES), 'shopping');
  add(splitList(STAPE_EXTRA_SOCIAL_SOURCES), 'social');
  add(splitList(STAPE_AI_ASSISTANT_SOURCES), 'ai');
  add(splitList(data.extraSearchSources), 'search');
  add(splitList(data.extraSocialSources), 'social');
  add(splitList(data.extraVideoSources), 'video');
  add(splitList(data.extraShoppingSources), 'shopping');
  return categories;
}

function isUsableRegex(pattern) {
  if (!pattern) return false;
  let depth = 0;
  let inClass = false;
  let previous = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern.charAt(i);
    if (c === '\\') {
      if (i === pattern.length - 1) return false;
      i++;
      previous = 'x';
      continue;
    }
    if (inClass) {
      if (c === ']') inClass = false;
      previous = 'x';
      continue;
    }
    if (c === '[') inClass = true;
    else if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth < 0) return false;
    } else if ((c === '*' || c === '+' || c === '?' || c === '{') && (previous === '' || previous === '(' || previous === '|')) {
      return false;
    }
    previous = c;
  }
  return depth === 0 && !inClass;
}

function matchesRegex(value, pattern) {
  return isUsableRegex(pattern) && !!value.match(pattern);
}

// Registrable name of a hostname, e.g. google for www.google.co.uk or mail.google.com.
function getSiteName(hostname) {
  const labels = hostname.split('.');
  if (labels.length < 2) return hostname;
  const secondLevel = ['co', 'com', 'net', 'org', 'gov', 'edu', 'ac', 'ne', 'or'];
  const suffixLength = labels.length > 2 && secondLevel.indexOf(labels[labels.length - 2]) !== -1 ? 2 : 1;
  return labels[labels.length - 1 - suffixLength];
}

function getSourceCategory(source, categories) {
  const category = source ? categories[source] : null;
  return getType(category) === 'string' ? category : null;
}

function getHostname(url) {
  const parsed = url ? parseUrl(makeString(url)) : undefined;
  return parsed && parsed.hostname ? parsed.hostname.toLowerCase() : '';
}

function stripWww(hostname) {
  return hostname.indexOf('www.') === 0 ? hostname.slice(4) : hostname;
}

function isOwnHostname(hostname, pageHostname, ownDomains) {
  if (!hostname) return false;
  if (hostname === pageHostname) return true;
  return ownDomains.some((row) => {
    const domain = normalize(row && row.domain);
    if (!domain) return false;
    return hostname === domain || hostname.slice(-(domain.length + 1)) === '.' + domain;
  });
}

function classifyReferrer(referrer, pageHostname, config) {
  const hostname = getHostname(referrer);
  if (!hostname || isOwnHostname(hostname, pageHostname, config.ownDomains)) return null;
  if (matchesRegex(hostname, config.excludeReferrerExpression)) return null;
  const source = stripWww(hostname);
  const category = getSourceCategory(source, config.categories);
  if (category === 'search') return { source: source, medium: 'organic' };
  if (category === 'ai') return { source: source, medium: 'ai-assistant' };
  if (category) return { source: source, medium: 'referral' };
  if (matchesRegex(hostname, config.searchEngineExpression)) {
    return { source: getSiteName(source), medium: 'organic' };
  }
  return { source: source, medium: 'referral' };
}

function inferFromClickIds(clickIds, allowFbclid) {
  for (let i = 0; i < CLICK_ID_PARAMS.length; i++) {
    const param = CLICK_ID_PARAMS[i];
    if (!clickIds[param]) continue;
    if (param === 'fbclid' && !allowFbclid) continue;
    if (CLICK_ID_INFERENCE[param]) return CLICK_ID_INFERENCE[param];
  }
  return null;
}

function getClickIdsFromUrl(url) {
  const clickIds = {};
  const parsed = url ? parseUrl(makeString(url)) : undefined;
  if (!parsed) return clickIds;
  CLICK_ID_PARAMS.forEach((param) => {
    const value = parsed.searchParams[param];
    const first = getType(value) === 'array' ? value[0] : value;
    if (first) clickIds[param] = makeString(first);
  });
  return clickIds;
}

function applyDefaultRules(input, categories) {
  const source = input.source;
  const medium = input.medium;
  const campaign = input.campaign;
  const category = getSourceCategory(source, categories);
  const paid = !!medium.match(PAID_MEDIUM_REGEX);
  const shopCampaign = !!campaign.match(SHOP_CAMPAIGN_REGEX);

  if (source === '(direct)' && (medium === '(none)' || medium === '(not set)')) return 'Direct';
  if (campaign.indexOf('cross-network') !== -1) return 'Cross-network';
  if ((category === 'shopping' || shopCampaign) && paid) return 'Paid Shopping';
  if (category === 'search' && paid) return 'Paid Search';
  if (category === 'social' && paid) return 'Paid Social';
  if (category === 'video' && paid) return 'Paid Video';
  if (DISPLAY_MEDIUMS.indexOf(medium) !== -1) return 'Display';
  if (paid) return 'Paid Other';
  if (category === 'shopping' || shopCampaign) return 'Organic Shopping';
  if (category === 'social' || SOCIAL_MEDIUMS.indexOf(medium) !== -1) return 'Organic Social';
  if (category === 'video' || medium.match(VIDEO_MEDIUM_REGEX)) return 'Organic Video';
  if (category === 'search' || medium === 'organic') return 'Organic Search';
  if (category === 'ai' || medium === 'ai-assistant') return 'AI Assistant';
  if (REFERRAL_MEDIUMS.indexOf(medium) !== -1) return 'Referral';
  if (EMAIL_VALUES.indexOf(source) !== -1 || EMAIL_VALUES.indexOf(medium) !== -1) return 'Email';
  if (medium === 'affiliate') return 'Affiliates';
  if (medium === 'audio') return 'Audio';
  if (source === 'sms' || medium === 'sms') return 'SMS';
  if (
    medium.slice(-4) === 'push' ||
    medium.indexOf('mobile') !== -1 ||
    medium.indexOf('notification') !== -1 ||
    source === 'firebase'
  ) {
    return 'Mobile Push Notifications';
  }
  return null;
}

function matchesCondition(op, actual, expected) {
  const value = normalize(expected);
  if (op === 'regex') return matchesRegex(actual, makeString(expected).trim());
  if (!op || op === 'equals') return actual === value;
  if (op === 'contains') return actual.indexOf(value) !== -1;
  if (op === 'starts_with') return actual.indexOf(value) === 0;
  if (op === 'ends_with') return value.length <= actual.length && actual.slice(actual.length - value.length) === value;
  return false;
}

function matchesRule(rule, input) {
  if (!rule || !rule.channel) return false;
  let conditions = 0;
  const fields = [
    ['sourceOp', 'sourceValue', input.source],
    ['mediumOp', 'mediumValue', input.medium],
    ['campaignOp', 'campaignValue', input.campaign],
    ['referrerOp', 'referrerValue', input.referrerHost]
  ];
  for (let i = 0; i < fields.length; i++) {
    // A condition is active when it has a value; "any" with a value means equals.
    const expected = rule[fields[i][1]];
    if (expected === undefined || expected === null || makeString(expected).trim() === '') continue;
    conditions++;
    if (!matchesCondition(rule[fields[i][0]], fields[i][2], expected)) return false;
  }
  const clickIdParam = rule.clickIdParam ? makeString(rule.clickIdParam).trim() : '';
  if (clickIdParam) {
    conditions++;
    if (!input.clickIds[clickIdParam]) return false;
  }
  return conditions > 0;
}

function applyCustomRules(input, rules) {
  for (let i = 0; i < rules.length; i++) {
    if (matchesRule(rules[i], input)) return rules[i];
  }
  return null;
}

function applySourceAliases(source, aliases) {
  if (!source) return source;
  for (let i = 0; i < aliases.length; i++) {
    const alias = aliases[i] || {};
    const value = normalize(alias.value);
    if (!value) continue;
    let matched;
    if (alias.matchType === 'contains') matched = source.indexOf(value) !== -1;
    else if (alias.matchType === 'regex') matched = matchesRegex(source, makeString(alias.value).trim());
    else matched = source === value;
    if (matched) return normalize(alias.cleanSource) || source;
  }
  return source;
}

function groupChannel(input, config) {
  let source = applySourceAliases(stripWww(normalize(input.source)), config.aliases);
  let medium = normalize(input.medium);
  const campaign = normalize(input.campaign);
  const clickIds = input.clickIds || {};

  if (!source && !medium) {
    const fallback =
      (config.clickIdInference && inferFromClickIds(clickIds, config.inferFromFbclid)) ||
      classifyReferrer(input.referrer, input.pageHostname || '', config);
    if (fallback) {
      source = applySourceAliases(fallback.source, config.aliases);
      medium = fallback.medium;
    }
  }

  // A first touch stored by Channel Flow for a direct visit is (direct) / (none).
  const isDirect =
    (!source && !medium) ||
    (source === '(direct)' && (!medium || medium === '(none)' || medium === '(not set)'));
  if (isDirect) {
    source = '(direct)';
    medium = '(none)';
  }

  const ruleInput = {
    source: source,
    medium: medium,
    campaign: campaign,
    referrerHost: stripWww(getHostname(input.referrer)),
    clickIds: clickIds
  };
  const customRule = applyCustomRules(ruleInput, config.customRules);
  if (customRule) return result(makeString(customRule.channel), 'custom:' + makeString(customRule.name || ''));

  if (isDirect) return result(config.directLabel, 'direct');

  const defaultChannel = config.useDefaultRules ? applyDefaultRules(ruleInput, config.categories) : null;
  if (defaultChannel === 'Direct') return result(config.directLabel, 'direct');
  if (defaultChannel) return result(defaultChannel, 'default:' + defaultChannel);
  return result(config.unassignedLabel, 'fallback');

  function result(channel, matchedRule) {
    return {
      channel: channel,
      source: source,
      medium: medium,
      campaign: campaign,
      matchedRule: matchedRule
    };
  }
}

function getInputFromUrl(url, referrer) {
  const parsed = url ? parseUrl(makeString(url)) : undefined;
  const param = (name) => {
    const value = parsed ? parsed.searchParams[name] : undefined;
    const first = getType(value) === 'array' ? value[0] : value;
    return first ? makeString(first) : '';
  };
  return {
    source: param('utm_source'),
    medium: param('utm_medium'),
    campaign: param('utm_campaign'),
    hasUtm: ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id'].some((name) => !!param(name)),
    referrer: referrer || '',
    pageHostname: parsed && parsed.hostname ? parsed.hostname.toLowerCase() : '',
    clickIds: getClickIdsFromUrl(url)
  };
}

function hasNonReferrerSignal(input) {
  if (input.hasUtm || normalize(input.source) || normalize(input.medium) || normalize(input.campaign)) return true;
  return Object.keys(input.clickIds || {}).length > 0;
}

function hasMarketingSignal(input, config) {
  return hasNonReferrerSignal(input) || !!classifyReferrer(input.referrer, input.pageHostname || '', config);
}

// In single-page apps the page keeps reporting the landing referrer after route changes:
// a page whose only signal is the referrer the stored touch came from is the same touch.
function isSameReferrerTouch(page, touch) {
  if (!touch || hasNonReferrerSignal(page)) return false;
  const pageReferrer = stripWww(getHostname(page.referrer));
  return !!pageReferrer && pageReferrer === stripWww(getHostname(touch.referrer));
}

function getEmptyInput() {
  return { source: '', medium: '', campaign: '', referrer: '', pageHostname: '', clickIds: {} };
}

// readers: { page: () => input, touch: (prefix) => input or null, custom: () => input }
function selectInput(mode, readers, config) {
  if (mode === 'custom') return readers.custom();
  if (mode !== 'cf_first' && mode !== 'cf_last') return readers.page();
  const useCurrentPage = data.useCurrentPage !== false;
  const page = useCurrentPage ? readers.page() : null;
  const touch = readers.touch(mode === 'cf_first' ? 'cf_first_' : 'cf_last_');
  if (mode === 'cf_last' && page && hasMarketingSignal(page, config) && !isSameReferrerTouch(page, touch)) {
    return page;
  }
  return touch || page || getEmptyInput();
}

function formatOutput(result, outputType) {
  if (outputType === 'object') return result;
  if (outputType === 'source') return result.source;
  if (outputType === 'medium') return result.medium;
  if (outputType === 'matchedRule') return result.matchedRule;
  return result.channel;
}
// --- core end ---

/*==============================================================================
Readers
==============================================================================*/

function getPageInput() {
  return getInputFromUrl(
    data.pageUrl || getUrl(),
    data.pageReferrer || getReferrerUrl()
  );
}

function getCookie(name) {
  const value = getCookieValues(name, false)[0];
  if (!value) return '';
  return decodeUriComponent(value) || value;
}

function getTouchInput(prefix) {
  if (!getCookie(prefix + 'ts')) return null;
  const clickIds = {};
  CLICK_ID_PARAMS.forEach((param) => {
    const value = getCookie(prefix + param);
    if (value) clickIds[param] = value;
  });
  return {
    source: getCookie(prefix + 'source'),
    medium: getCookie(prefix + 'medium'),
    campaign: getCookie(prefix + 'campaign'),
    referrer: getCookie(prefix + 'referrer'),
    pageHostname: getHostname(getCookie(prefix + 'landing_page')),
    clickIds: clickIds
  };
}

function getCustomInput() {
  return {
    source: data.customSource,
    medium: data.customMedium,
    campaign: data.customCampaign,
    referrer: data.customReferrer,
    pageHostname: getHostname(data.customUrl),
    clickIds: getClickIdsFromUrl(data.customUrl)
  };
}

/*==============================================================================
Main
==============================================================================*/

const config = buildConfig();
const input = selectInput(
  data.inputMode,
  { page: getPageInput, touch: getTouchInput, custom: getCustomInput },
  config
);

return formatOutput(groupChannel(input, config), data.outputType);
