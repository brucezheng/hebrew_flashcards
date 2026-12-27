// How each verse of the reading practices (The Creation Narrative, Psalms 1 and 2) is
// read aloud, a phrase at a time, for scripts/record-audio.mjs: a voice left to itself
// reads every verse the same way, whatever it says.
//
// Where a phrase ends follows the cantillation marks (the te'amim) of the Westminster
// Leningrad Codex: the ones that divide a verse. Some of the slightest are left out, so
// a phrase isn't cut into single words, and "And there was evening" has a pause of its own.
// The Psalms have marks of their own: where a verse has an oleh we-yored, that's its main
// pause, and the atnah comes second.
//
// The pitch stays close to the voice's own, and every phrase ends lower than it started:
// a high voice, or one that ends on a rise, sounds unsure, as if it were asking. What
// matters most is said slower and louder instead. Only a real question (Psalm 2:1) rises.
//
// Each phrase has:
//   say     its words, just as the verse writes them. A verse's phrases, in order, are the verse.
//   how     the direction, in words, for whoever listens through them
//   speed   against the voice's own speed, in percent
//   pitch   at its start, middle and end, in semitones above or below the voice's own.
//           Azure moves it two to four times as far as it's asked to, so these are small.
//   volume  louder or softer, in percent
//   pause   the silence after it, in milliseconds
//   asks    true for a verse's last phrase when the verse is a question, so the voice rises at its end
//
// A verse that isn't here is read with one pause, at its main one (the atnah).

export const VERSE_DIRECTION = {
  'Genesis 1:1': [
    { say: 'בְּרֵאשִׁית', how: 'A calm start that comes down: a statement', speed: -29, pitch: [0, -0.2, -1.3], volume: 0, pause: 380 },
    { say: 'בָּרָא אֱלֹהִים', how: 'Fuller and firm: God creates', speed: -24, pitch: [0.3, 0.4, -1], volume: 10, pause: 600 },
    { say: 'אֵת הַשָּׁמַיִם', how: 'Open, for the heavens', speed: -23, pitch: [0.3, 0.4, -0.8], volume: 5, pause: 300 },
    { say: 'וְאֵת הָאָרֶץ', how: 'Low, for the earth', speed: -28, pitch: [-0.2, -0.7, -2.2], volume: 0, pause: 0 },
  ],
  'Genesis 1:2': [
    { say: 'וְהָאָרֶץ', how: 'Plain', speed: -22, pitch: [0, 0, -0.6], volume: 0, pause: 130 },
    { say: 'הָיְתָה תֹהוּ', how: 'Slow and empty', speed: -26, pitch: [-0.6, -0.6, -1.2], volume: -5, pause: 130 },
    { say: 'וָבֹהוּ', how: 'Slower still, hollow', speed: -30, pitch: [-1.2, -1.8, -1.8], volume: -8, pause: 400 },
    { say: 'וְחֹשֶׁךְ עַל־פְּנֵי תְהוֹם', how: 'Dark: low and hushed, then a long wait', speed: -30, pitch: [-1.2, -1.8, -3], volume: -12, pause: 750 },
    { say: 'וְרוּחַ אֱלֹהִים', how: 'Fuller, for the Spirit of God', speed: -24, pitch: [0.2, 0.3, -0.7], volume: 3, pause: 320 },
    { say: 'מְרַחֶפֶת עַל־פְּנֵי הַמָּיִם', how: 'Slow and floating, then settles', speed: -29, pitch: [0.2, 0, -1.4], volume: -3, pause: 0 },
  ],
  'Genesis 1:3': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'יְהִי אוֹר', how: 'Slow, loud and firm: a command, then a long wait', speed: -34, pitch: [0.4, 0.4, -0.9], volume: 15, pause: 800 },
    { say: 'וַיְהִי־אוֹר', how: 'Quiet: it simply happens', speed: -28, pitch: [-0.6, -0.6, -1.2], volume: -6, pause: 0 },
  ],
  'Genesis 1:4': [
    { say: 'וַיַּרְא אֱלֹהִים אֶת־הָאוֹר', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 320 },
    { say: 'כִּי־טוֹב', how: 'Warm and satisfied', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 600 },
    { say: 'וַיַּבְדֵּל אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 250 },
    { say: 'בֵּין הָאוֹר וּבֵין הַחֹשֶׁךְ', how: 'Full for the light, low for the darkness', speed: -24, pitch: [0.3, 0, -1.6], volume: 0, pause: 0 },
  ],
  'Genesis 1:5': [
    { say: 'וַיִּקְרָא אֱלֹהִים לָאוֹר יוֹם', how: 'Full and clear, for the light', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 330 },
    { say: 'וְלַחֹשֶׁךְ קָרָא לָיְלָה', how: 'Low, for the darkness', speed: -26, pitch: [-0.9, -1.2, -2], volume: -9, pause: 600 },
    { say: 'וַיְהִי־עֶרֶב', how: 'Evening: low and quiet', speed: -25, pitch: [-0.4, -0.7, -1.8], volume: -4, pause: 220 },
    { say: 'וַיְהִי־בֹקֶר', how: 'Morning: steady, a little fuller', speed: -24, pitch: [-0.2, -0.4, -1.3], volume: 3, pause: 320 },
    { say: 'יוֹם אֶחָד', how: 'The day comes to a close', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Genesis 1:6': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'יְהִי רָקִיעַ בְּתוֹךְ הַמָּיִם', how: 'Slow and firm: a command', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 500 },
    { say: 'וִיהִי מַבְדִּיל', how: 'Carries on, with more to come', speed: -20, pitch: [0.2, 0.2, -0.8], volume: 2, pause: 220 },
    { say: 'בֵּין מַיִם לָמָיִם', how: 'Firm, coming down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Genesis 1:7': [
    { say: 'וַיַּעַשׂ אֱלֹהִים אֶת־הָרָקִיעַ', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 320 },
    { say: 'וַיַּבְדֵּל בֵּין הַמַּיִם', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 150 },
    { say: 'אֲשֶׁר מִתַּחַת לָרָקִיעַ', how: 'Low, for the waters below', speed: -26, pitch: [-0.9, -1.2, -2], volume: -9, pause: 380 },
    { say: 'וּבֵין הַמַּיִם', how: 'Carries on', speed: -20, pitch: [0.2, 0.2, -0.8], volume: 2, pause: 160 },
    { say: 'אֲשֶׁר מֵעַל לָרָקִיעַ', how: 'Fuller, for the waters above', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 620 },
    { say: 'וַיְהִי־כֵן', how: 'Quiet: it simply happens', speed: -28, pitch: [-0.6, -0.6, -1.4], volume: -6, pause: 0 },
  ],
  'Genesis 1:8': [
    { say: 'וַיִּקְרָא אֱלֹהִים לָרָקִיעַ', how: 'Builds up to the name', speed: -20, pitch: [0.2, 0.2, -0.8], volume: 2, pause: 260 },
    { say: 'שָׁמָיִם', how: 'The name, with weight', speed: -27, pitch: [0.3, 0.4, -1.2], volume: 8, pause: 600 },
    { say: 'וַיְהִי־עֶרֶב', how: 'Evening: low and quiet', speed: -25, pitch: [-0.4, -0.7, -1.8], volume: -4, pause: 220 },
    { say: 'וַיְהִי־בֹקֶר', how: 'Morning: steady, a little fuller', speed: -24, pitch: [-0.2, -0.4, -1.3], volume: 3, pause: 320 },
    { say: 'יוֹם שֵׁנִי', how: 'The day comes to a close', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Genesis 1:9': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'יִקָּווּ הַמַּיִם מִתַּחַת הַשָּׁמַיִם', how: 'Slow and firm: a command', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 180 },
    { say: 'אֶל־מָקוֹם אֶחָד', how: 'Gathers in and comes down', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 360 },
    { say: 'וְתֵרָאֶה הַיַּבָּשָׁה', how: 'Firm again, as the land appears', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 650 },
    { say: 'וַיְהִי־כֵן', how: 'Quiet: it simply happens', speed: -28, pitch: [-0.6, -0.6, -1.4], volume: -6, pause: 0 },
  ],
  'Genesis 1:10': [
    { say: 'וַיִּקְרָא אֱלֹהִים לַיַּבָּשָׁה', how: 'Builds up to the name', speed: -20, pitch: [0.2, 0.2, -0.8], volume: 2, pause: 200 },
    { say: 'אֶרֶץ', how: 'The name, with weight', speed: -27, pitch: [0.3, 0.4, -1.2], volume: 8, pause: 380 },
    { say: 'וּלְמִקְוֵה הַמַּיִם קָרָא יַמִּים', how: 'The second name, the same way', speed: -27, pitch: [0.3, 0.4, -1.2], volume: 8, pause: 600 },
    { say: 'וַיַּרְא אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 280 },
    { say: 'כִּי־טוֹב', how: 'Warm and satisfied', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 0 },
  ],
  'Genesis 1:11': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'תַּדְשֵׁא הָאָרֶץ דֶּשֶׁא', how: 'Slow and firm: a command', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 320 },
    { say: 'עֵשֶׂב מַזְרִיעַ זֶרַע', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 300 },
    { say: 'עֵץ פְּרִי עֹשֶׂה פְּרִי לְמִינוֹ', how: 'The list goes on', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 300 },
    { say: 'אֲשֶׁר זַרְעוֹ־בוֹ עַל־הָאָרֶץ', how: 'Comes down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 650 },
    { say: 'וַיְהִי־כֵן', how: 'Quiet: it simply happens', speed: -28, pitch: [-0.6, -0.6, -1.4], volume: -6, pause: 0 },
  ],
  'Genesis 1:12': [
    { say: 'וַתּוֹצֵא הָאָרֶץ דֶּשֶׁא', how: 'Bright: the earth answers', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 260 },
    { say: 'עֵשֶׂב מַזְרִיעַ זֶרַע לְמִינֵהוּ', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 320 },
    { say: 'וְעֵץ עֹשֶׂה־פְּרִי', how: 'The list goes on', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 160 },
    { say: 'אֲשֶׁר זַרְעוֹ־בוֹ לְמִינֵהוּ', how: 'Comes down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 600 },
    { say: 'וַיַּרְא אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 280 },
    { say: 'כִּי־טוֹב', how: 'Warm and satisfied', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 0 },
  ],
  'Genesis 1:13': [
    { say: 'וַיְהִי־עֶרֶב', how: 'Evening: low and quiet', speed: -25, pitch: [-0.4, -0.7, -1.8], volume: -4, pause: 220 },
    { say: 'וַיְהִי־בֹקֶר', how: 'Morning: steady, a little fuller', speed: -24, pitch: [-0.2, -0.4, -1.3], volume: 3, pause: 320 },
    { say: 'יוֹם שְׁלִישִׁי', how: 'The day comes to a close', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Genesis 1:14': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'יְהִי מְאֹרֹת בִּרְקִיעַ הַשָּׁמַיִם', how: 'Slow and firm: a command', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 330 },
    { say: 'לְהַבְדִּיל בֵּין הַיּוֹם וּבֵין הַלָּיְלָה', how: 'Full for the day, low for the night', speed: -24, pitch: [0.3, 0, -1.6], volume: 0, pause: 600 },
    { say: 'וְהָיוּ לְאֹתֹת וּלְמוֹעֲדִים', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 300 },
    { say: 'וּלְיָמִים וְשָׁנִים', how: 'Comes down, but not to a full stop: God is still speaking', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Genesis 1:15': [
    { say: 'וְהָיוּ לִמְאוֹרֹת בִּרְקִיעַ הַשָּׁמַיִם', how: 'Carries on, with more to come', speed: -20, pitch: [0.2, 0.2, -0.8], volume: 2, pause: 330 },
    { say: 'לְהָאִיר עַל־הָאָרֶץ', how: 'Bright, for the light on the earth', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 650 },
    { say: 'וַיְהִי־כֵן', how: 'Quiet: it simply happens', speed: -28, pitch: [-0.6, -0.6, -1.4], volume: -6, pause: 0 },
  ],
  'Genesis 1:16': [
    { say: 'וַיַּעַשׂ אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 250 },
    { say: 'אֶת־שְׁנֵי הַמְּאֹרֹת הַגְּדֹלִים', how: 'Fuller, for the two great lights', speed: -23, pitch: [0.3, 0.4, -1], volume: 6, pause: 600 },
    { say: 'אֶת־הַמָּאוֹר הַגָּדֹל', how: 'Strong, for the greater light', speed: -23, pitch: [0.4, 0.5, -0.6], volume: 11, pause: 160 },
    { say: 'לְמֶמְשֶׁלֶת הַיּוֹם', how: 'Firm, for the day', speed: -21, pitch: [0.2, 0, -1], volume: 4, pause: 420 },
    { say: 'וְאֶת־הַמָּאוֹר הַקָּטֹן', how: 'Low, for the lesser light', speed: -24, pitch: [-0.6, -0.6, -1.2], volume: -8, pause: 160 },
    { say: 'לְמֶמְשֶׁלֶת הַלַּיְלָה', how: 'Lower still, for the night', speed: -24, pitch: [-1.2, -1.2, -1.8], volume: -10, pause: 450 },
    { say: 'וְאֵת הַכּוֹכָבִים', how: 'Slow and hushed, for the stars', speed: -32, pitch: [0, -0.2, -1.8], volume: -3, pause: 0 },
  ],
  'Genesis 1:17': [
    { say: 'וַיִּתֵּן אֹתָם אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 220 },
    { say: 'בִּרְקִיעַ הַשָּׁמָיִם', how: 'Open, for the heavens', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 420 },
    { say: 'לְהָאִיר עַל־הָאָרֶץ', how: 'Comes down to the earth', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Genesis 1:18': [
    { say: 'וְלִמְשֹׁל בַּיּוֹם וּבַלַּיְלָה', how: 'Full for the day, low for the night', speed: -24, pitch: [0.3, 0, -1.6], volume: 0, pause: 330 },
    { say: 'וּלֲהַבְדִּיל בֵּין הָאוֹר וּבֵין הַחֹשֶׁךְ', how: 'Full for the light, low for the darkness', speed: -24, pitch: [0.3, 0, -1.6], volume: 0, pause: 600 },
    { say: 'וַיַּרְא אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 280 },
    { say: 'כִּי־טוֹב', how: 'Warm and satisfied', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 0 },
  ],
  'Genesis 1:19': [
    { say: 'וַיְהִי־עֶרֶב', how: 'Evening: low and quiet', speed: -25, pitch: [-0.4, -0.7, -1.8], volume: -4, pause: 220 },
    { say: 'וַיְהִי־בֹקֶר', how: 'Morning: steady, a little fuller', speed: -24, pitch: [-0.2, -0.4, -1.3], volume: 3, pause: 320 },
    { say: 'יוֹם רְבִיעִי', how: 'The day comes to a close', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Genesis 1:20': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'יִשְׁרְצוּ הַמַּיִם שֶׁרֶץ נֶפֶשׁ חַיָּה', how: 'Lively: a command', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 550 },
    { say: 'וְעוֹף יְעוֹפֵף עַל־הָאָרֶץ', how: 'Light, as the birds fly up', speed: -24, pitch: [-0.2, -0.4, -1.3], volume: 3, pause: 220 },
    { say: 'עַל־פְּנֵי רְקִיעַ הַשָּׁמָיִם', how: 'Open, across the heavens', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 0 },
  ],
  'Genesis 1:21': [
    { say: 'וַיִּבְרָא אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 200 },
    { say: 'אֶת־הַתַּנִּינִם הַגְּדֹלִים', how: 'Slow and heavy, for the great sea creatures', speed: -28, pitch: [0, 0.1, -1.4], volume: 9, pause: 560 },
    { say: 'וְאֵת כָּל־נֶפֶשׁ הַחַיָּה הָרֹמֶשֶׂת', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 180 },
    { say: 'אֲשֶׁר שָׁרְצוּ הַמַּיִם לְמִינֵהֶם', how: 'The list goes on', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 260 },
    { say: 'וְאֵת כָּל־עוֹף כָּנָף לְמִינֵהוּ', how: 'Light and clear, for the birds', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 480 },
    { say: 'וַיַּרְא אֱלֹהִים כִּי־טוֹב', how: 'Warm and satisfied', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 0 },
  ],
  'Genesis 1:22': [
    { say: 'וַיְבָרֶךְ אֹתָם אֱלֹהִים לֵאמֹר', how: 'Gentle: a blessing', speed: -27, pitch: [0, 0, -1.4], volume: -2, pause: 480 },
    { say: 'פְּרוּ וּרְבוּ', how: 'Glad and full', speed: -25, pitch: [0.4, 0.5, -0.8], volume: 10, pause: 200 },
    { say: 'וּמִלְאוּ אֶת־הַמַּיִם בַּיַּמִּים', how: 'Carries on, with more to come', speed: -20, pitch: [0.2, 0.2, -0.8], volume: 2, pause: 320 },
    { say: 'וְהָעוֹף יִרֶב בָּאָרֶץ', how: 'Light and clear, for the birds', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 0 },
  ],
  'Genesis 1:23': [
    { say: 'וַיְהִי־עֶרֶב', how: 'Evening: low and quiet', speed: -25, pitch: [-0.4, -0.7, -1.8], volume: -4, pause: 220 },
    { say: 'וַיְהִי־בֹקֶר', how: 'Morning: steady, a little fuller', speed: -24, pitch: [-0.2, -0.4, -1.3], volume: 3, pause: 320 },
    { say: 'יוֹם חֲמִישִׁי', how: 'The day comes to a close', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Genesis 1:24': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'תּוֹצֵא הָאָרֶץ נֶפֶשׁ חַיָּה לְמִינָהּ', how: 'Slow and firm: a command', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 350 },
    { say: 'בְּהֵמָה וָרֶמֶשׂ', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 160 },
    { say: 'וְחַיְתוֹ־אֶרֶץ לְמִינָהּ', how: 'Comes down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 650 },
    { say: 'וַיְהִי־כֵן', how: 'Quiet: it simply happens', speed: -28, pitch: [-0.6, -0.6, -1.4], volume: -6, pause: 0 },
  ],
  'Genesis 1:25': [
    { say: 'וַיַּעַשׂ אֱלֹהִים אֶת־חַיַּת הָאָרֶץ לְמִינָהּ', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 220 },
    { say: 'וְאֶת־הַבְּהֵמָה לְמִינָהּ', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 320 },
    { say: 'וְאֵת כָּל־רֶמֶשׂ הָאֲדָמָה לְמִינֵהוּ', how: 'Comes down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 600 },
    { say: 'וַיַּרְא אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 280 },
    { say: 'כִּי־טוֹב', how: 'Warm and satisfied', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 0 },
  ],
  'Genesis 1:26': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a longer wait: something new', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 480 },
    { say: 'נַעֲשֶׂה אָדָם', how: 'Slow and weighty', speed: -29, pitch: [0.2, 0.3, -0.7], volume: 7, pause: 230 },
    { say: 'בְּצַלְמֵנוּ כִּדְמוּתֵנוּ', how: 'Warm', speed: -28, pitch: [0.2, 0.3, -1.1], volume: 4, pause: 620 },
    { say: 'וְיִרְדּוּ בִדְגַת הַיָּם', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 160 },
    { say: 'וּבְעוֹף הַשָּׁמַיִם', how: 'Light and clear, for the birds', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 160 },
    { say: 'וּבַבְּהֵמָה וּבְכָל־הָאָרֶץ', how: 'The list goes on', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 330 },
    { say: 'וּבְכָל־הָרֶמֶשׂ הָרֹמֵשׂ עַל־הָאָרֶץ', how: 'Comes down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Genesis 1:27': [
    { say: 'וַיִּבְרָא אֱלֹהִים אֶת־הָאָדָם בְּצַלְמוֹ', how: 'Slow and full: the high point of the day', speed: -27, pitch: [0.3, 0.4, -1], volume: 6, pause: 440 },
    { say: 'בְּצֶלֶם אֱלֹהִים בָּרָא אֹתוֹ', how: 'Slower and stronger, with awe', speed: -29, pitch: [0.3, 0.4, -1.2], volume: 8, pause: 620 },
    { say: 'זָכָר וּנְקֵבָה', how: 'Gentle', speed: -27, pitch: [0, 0, -1.4], volume: -2, pause: 300 },
    { say: 'בָּרָא אֹתָם', how: 'Falls to a close', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Genesis 1:28': [
    { say: 'וַיְבָרֶךְ אֹתָם אֱלֹהִים', how: 'Gentle: a blessing', speed: -27, pitch: [0, 0, -1.4], volume: -2, pause: 280 },
    { say: 'וַיֹּאמֶר לָהֶם אֱלֹהִים', how: 'Plain telling, then a wait', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'פְּרוּ וּרְבוּ', how: 'Glad and full', speed: -25, pitch: [0.4, 0.5, -0.8], volume: 10, pause: 200 },
    { say: 'וּמִלְאוּ אֶת־הָאָרֶץ וְכִבְשֻׁהָ', how: 'Strong: a command', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 560 },
    { say: 'וּרְדוּ בִּדְגַת הַיָּם', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 160 },
    { say: 'וּבְעוֹף הַשָּׁמַיִם', how: 'Light and clear, for the birds', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 300 },
    { say: 'וּבְכָל־חַיָּה הָרֹמֶשֶׂת עַל־הָאָרֶץ', how: 'Comes down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Genesis 1:29': [
    { say: 'וַיֹּאמֶר אֱלֹהִים', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 400 },
    { say: 'הִנֵּה נָתַתִּי לָכֶם', how: 'Warm: a gift', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 200 },
    { say: 'אֶת־כָּל־עֵשֶׂב זֹרֵעַ זֶרַע', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 180 },
    { say: 'אֲשֶׁר עַל־פְּנֵי כָל־הָאָרֶץ', how: 'The list goes on', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 350 },
    { say: 'וְאֶת־כָּל־הָעֵץ', how: 'The list goes on', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 160 },
    { say: 'אֲשֶׁר־בּוֹ פְרִי־עֵץ זֹרֵעַ זָרַע', how: 'Comes down', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 520 },
    { say: 'לָכֶם יִהְיֶה לְאָכְלָה', how: 'Warm: it is all for you', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 0 },
  ],
  'Genesis 1:30': [
    { say: 'וּלְכָל־חַיַּת הָאָרֶץ', how: 'A list: light and even', speed: -20, pitch: [0.1, 0.1, -0.8], volume: 0, pause: 160 },
    { say: 'וּלְכָל־עוֹף הַשָּׁמַיִם', how: 'Light and clear, for the birds', speed: -22, pitch: [0.3, 0.4, -0.8], volume: 7, pause: 160 },
    { say: 'וּלְכֹל רוֹמֵשׂ עַל־הָאָרֶץ', how: 'Low, for what creeps on the ground', speed: -26, pitch: [-0.9, -1.2, -2], volume: -9, pause: 160 },
    { say: 'אֲשֶׁר־בּוֹ נֶפֶשׁ חַיָּה', how: 'Gentle, for the living soul', speed: -27, pitch: [0, 0, -1.4], volume: -2, pause: 350 },
    { say: 'אֶת־כָּל־יֶרֶק עֵשֶׂב לְאָכְלָה', how: 'Comes down to finish', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 650 },
    { say: 'וַיְהִי־כֵן', how: 'Quiet: it simply happens', speed: -28, pitch: [-0.6, -0.6, -1.4], volume: -6, pause: 0 },
  ],
  'Genesis 1:31': [
    { say: 'וַיַּרְא אֱלֹהִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 150 },
    { say: 'אֶת־כָּל־אֲשֶׁר עָשָׂה', how: 'Builds', speed: -21, pitch: [0.1, 0.2, -0.7], volume: 2, pause: 380 },
    { say: 'וְהִנֵּה־טוֹב מְאֹד', how: 'Slow, glad and full: the high point of the chapter, then a long wait', speed: -30, pitch: [0.5, 0.8, -1.4], volume: 13, pause: 750 },
    { say: 'וַיְהִי־עֶרֶב', how: 'Evening: low and quiet', speed: -25, pitch: [-0.4, -0.7, -1.8], volume: -4, pause: 220 },
    { say: 'וַיְהִי־בֹקֶר', how: 'Morning: steady, a little fuller', speed: -24, pitch: [-0.2, -0.4, -1.3], volume: 3, pause: 320 },
    { say: 'יוֹם הַשִּׁשִּׁי', how: 'The day comes to a close', speed: -29, pitch: [-0.1, -0.4, -2], volume: 0, pause: 0 },
  ],
  'Genesis 2:1': [
    { say: 'וַיְכֻלּוּ הַשָּׁמַיִם וְהָאָרֶץ', how: 'Calm and stately', speed: -27, pitch: [0, 0.1, -1.1], volume: 0, pause: 400 },
    { say: 'וְכָל־צְבָאָם', how: 'Falls to a close', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Genesis 2:2': [
    { say: 'וַיְכַל אֱלֹהִים בַּיּוֹם הַשְּׁבִיעִי', how: 'Calm', speed: -25, pitch: [0, 0, -1], volume: 0, pause: 300 },
    { say: 'מְלַאכְתּוֹ אֲשֶׁר עָשָׂה', how: 'Comes down: the work is done', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 620 },
    { say: 'וַיִּשְׁבֹּת', how: 'Soft and slow: rest', speed: -30, pitch: [-0.6, -0.6, -1.2], volume: -6, pause: 260 },
    { say: 'בַּיּוֹם הַשְּׁבִיעִי', how: 'Gentle', speed: -27, pitch: [0, 0, -1.4], volume: -2, pause: 300 },
    { say: 'מִכָּל־מְלַאכְתּוֹ אֲשֶׁר עָשָׂה', how: 'Slows and falls away', speed: -28, pitch: [-0.1, -0.6, -2], volume: -5, pause: 0 },
  ],
  'Genesis 2:3': [
    { say: 'וַיְבָרֶךְ אֱלֹהִים אֶת־יוֹם הַשְּׁבִיעִי', how: 'Gentle: a blessing', speed: -27, pitch: [0, 0, -1.4], volume: -2, pause: 400 },
    { say: 'וַיְקַדֵּשׁ אֹתוֹ', how: 'Hushed: it is holy', speed: -30, pitch: [-0.4, -0.4, -1.4], volume: -6, pause: 640 },
    { say: 'כִּי בוֹ שָׁבַת', how: 'Soft: rest', speed: -28, pitch: [0, -0.2, -1.2], volume: -4, pause: 200 },
    { say: 'מִכָּל־מְלַאכְתּוֹ', how: 'Soft', speed: -26, pitch: [-0.1, -0.1, -1.1], volume: -2, pause: 300 },
    { say: 'אֲשֶׁר־בָּרָא אֱלֹהִים לַעֲשׂוֹת', how: 'Slows to the end of the story', speed: -29, pitch: [0, -0.4, -2.2], volume: 0, pause: 0 },
  ],
  'Psalm 1:1': [
    { say: 'אַשְׁרֵי־הָאִישׁ', how: 'Warm and sure: a blessing', speed: -27, pitch: [0.2, 0.3, -1.2], volume: 7, pause: 380 },
    { say: 'אֲשֶׁר לֹא הָלַךְ', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 140 },
    { say: 'בַּעֲצַת רְשָׁעִים', how: 'Low, for the wicked, then a long wait', speed: -26, pitch: [-0.9, -1.2, -2], volume: -9, pause: 620 },
    { say: 'וּבְדֶרֶךְ חַטָּאִים', how: 'The same again, a step further', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 130 },
    { say: 'לֹא עָמָד', how: 'Firm, and comes down', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 420 },
    { say: 'וּבְמוֹשַׁב לֵצִים', how: 'And a step further', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 130 },
    { say: 'לֹא יָשָׁב', how: 'Slows, and comes to a stop', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Psalm 1:2': [
    { say: 'כִּי אִם בְּתוֹרַת יְהוָה', how: 'Warm: the turn to what they love', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 180 },
    { say: 'חֶפְצוֹ', how: 'Slow and glad: their delight', speed: -29, pitch: [0.1, 0.1, -1.3], volume: 4, pause: 620 },
    { say: 'וּבְתוֹרָתוֹ יֶהְגֶּה', how: 'Low and thoughtful, as if murmuring it', speed: -28, pitch: [0, -0.5, -2.2], volume: -5, pause: 320 },
    { say: 'יוֹמָם וָלָיְלָה', how: 'Slow and even: day, and night', speed: -27, pitch: [-0.1, -0.4, -1.9], volume: 0, pause: 0 },
  ],
  'Psalm 1:3': [
    { say: 'וְהָיָה כְּעֵץ שָׁתוּל', how: 'Calm and rooted', speed: -26, pitch: [0, 0.1, -1], volume: 2, pause: 180 },
    { say: 'עַל־פַּלְגֵי מָיִם', how: 'Slow and flowing, like the water', speed: -27, pitch: [0, 0, -1.4], volume: 0, pause: 620 },
    { say: 'אֲשֶׁר פִּרְיוֹ יִתֵּן בְּעִתּוֹ', how: 'Warm, for the fruit', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 330 },
    { say: 'וְעָלֵהוּ לֹא־יִבּוֹל', how: 'Steady: it lasts', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 520 },
    { say: 'וְכֹל אֲשֶׁר־יַעֲשֶׂה', how: 'Builds', speed: -21, pitch: [0.3, 0, -1.9], volume: 3, pause: 160 },
    { say: 'יַצְלִיחַ', how: 'Slow and full: all of it does well', speed: -30, pitch: [0.3, 0.3, -1.5], volume: 8, pause: 0 },
  ],
  'Psalm 1:4': [
    { say: 'לֹא־כֵן הָרְשָׁעִים', how: 'Firm and flat: a hard turn', speed: -28, pitch: [0.2, 0.1, -1.4], volume: 9, pause: 560 },
    { say: 'כִּי אִם־כַּמֹּץ', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 140 },
    { say: 'אֲשֶׁר־תִּדְּפֶנּוּ רוּחַ', how: 'Light and thin: blown away', speed: -24, pitch: [-0.5, -0.7, -1.8], volume: -9, pause: 0 },
  ],
  'Psalm 1:5': [
    { say: 'עַל־כֵּן לֹא־יָקֻמוּ רְשָׁעִים', how: 'Plain telling', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 150 },
    { say: 'בַּמִּשְׁפָּט', how: 'Slow and weighty: the judgment', speed: -29, pitch: [0.1, 0, -1.4], volume: 7, pause: 480 },
    { say: 'וְחַטָּאִים', how: 'Low, for the sinners', speed: -26, pitch: [-0.9, -1.2, -2], volume: -9, pause: 140 },
    { say: 'בַּעֲדַת צַדִּיקִים', how: 'Steady, for the righteous', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Psalm 1:6': [
    { say: 'כִּי־יוֹדֵעַ יְהוָה', how: 'Warm and sure', speed: -26, pitch: [0.1, 0.2, -1], volume: 4, pause: 150 },
    { say: 'דֶּרֶךְ צַדִּיקִים', how: 'Warm, for the righteous, then a long wait', speed: -27, pitch: [0.2, 0.4, -1.2], volume: 5, pause: 620 },
    { say: 'וְדֶרֶךְ רְשָׁעִים', how: 'Low, for the wicked', speed: -26, pitch: [-0.9, -1.2, -2], volume: -9, pause: 260 },
    { say: 'תֹּאבֵד', how: 'Slow, and falls away to nothing', speed: -32, pitch: [-0.6, -0.9, -2], volume: -7, pause: 0 },
  ],
  'Psalm 2:1': [
    { say: 'לָמָּה רָגְשׁוּ גוֹיִם', how: 'Strong and amazed: why?', speed: -25, pitch: [0.8, 0.3, 0.5], volume: 11, pause: 480 },
    { say: 'וּלְאֻמִּים יֶהְגּוּ־רִיק', how: 'Slower, and up at the end: it’s a real question', speed: -27, pitch: [0, 0.1, 0.8], volume: 2, pause: 0, asks: true },
  ],
  'Psalm 2:2': [
    { say: 'יִתְיַצְּבוּ מַלְכֵי־אֶרֶץ', how: 'Hard and proud, for the kings', speed: -24, pitch: [0.2, 0.3, -0.9], volume: 8, pause: 260 },
    { say: 'וְרוֹזְנִים נוֹסְדוּ־יָחַד', how: 'Lower: they plot together', speed: -25, pitch: [0, 0, -1.2], volume: 4, pause: 560 },
    { say: 'עַל־יְהוָה', how: 'Slow and weighty: against the LORD', speed: -28, pitch: [0.3, 0.2, -1.9], volume: 8, pause: 200 },
    { say: 'וְעַל־מְשִׁיחוֹ', how: 'The same weight, coming down', speed: -28, pitch: [0, -0.1, -1.6], volume: 6, pause: 0 },
  ],
  'Psalm 2:3': [
    { say: 'נְנַתְּקָה אֶת־מוֹסְרוֹתֵימוֹ', how: 'The kings speak: loud and defiant', speed: -22, pitch: [0.4, 0.4, -1], volume: 13, pause: 420 },
    { say: 'וְנַשְׁלִיכָה מִמֶּנּוּ עֲבֹתֵימוֹ', how: 'Just as hard, to the end', speed: -23, pitch: [0.3, 0.2, -1.3], volume: 12, pause: 0 },
  ],
  'Psalm 2:4': [
    { say: 'יוֹשֵׁב בַּשָּׁמַיִם', how: 'Calm and high above it all', speed: -27, pitch: [0.2, 0.2, -1], volume: 3, pause: 260 },
    { say: 'יִשְׂחָק', how: 'Slow and easy: God laughs', speed: -29, pitch: [0.2, 0, -2.1], volume: 5, pause: 560 },
    { say: 'אֲדֹנָי יִלְעַג־לָמוֹ', how: 'Dry and unworried', speed: -27, pitch: [-0.1, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Psalm 2:5': [
    { say: 'אָז יְדַבֵּר אֵלֵימוֹ בְאַפּוֹ', how: 'Low and stern: the mood turns', speed: -28, pitch: [0, -0.4, -2.2], volume: 8, pause: 520 },
    { say: 'וּבַחֲרוֹנוֹ יְבַהֲלֵמוֹ', how: 'Slow, loud and dark', speed: -29, pitch: [-0.1, -0.3, -1.8], volume: 13, pause: 0 },
  ],
  'Psalm 2:6': [
    { say: 'וַאֲנִי', how: 'God speaks: slow and strong', speed: -29, pitch: [0.2, 0.2, -1], volume: 11, pause: 230 },
    { say: 'נָסַכְתִּי מַלְכִּי', how: 'Firm: it’s already done', speed: -28, pitch: [0.5, 0.5, -0.8], volume: 14, pause: 480 },
    { say: 'עַל־צִיּוֹן', how: 'The name, with weight', speed: -27, pitch: [0.3, 0.4, -1.2], volume: 8, pause: 220 },
    { say: 'הַר־קָדְשִׁי', how: 'Firm, and comes down', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 0 },
  ],
  'Psalm 2:7': [
    { say: 'אֲסַפְּרָה אֶל חֹק', how: 'The king speaks: clear and steady', speed: -24, pitch: [0, 0, -1.1], volume: 2, pause: 580 },
    { say: 'יְהוָה אָמַר אֵלַי', how: 'Plain telling, then a wait for what God says', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 420 },
    { say: 'בְּנִי אַתָּה', how: 'Slow and tender: my son', speed: -30, pitch: [0.1, 0.1, -1.3], volume: 4, pause: 480 },
    { say: 'אֲנִי הַיּוֹם יְלִדְתִּיךָ', how: 'Gentle, and comes to rest', speed: -27, pitch: [0, 0, -1.4], volume: -2, pause: 0 },
  ],
  'Psalm 2:8': [
    { say: 'שְׁאַל מִמֶּנִּי', how: 'Warm: an offer', speed: -26, pitch: [0.1, 0.2, -1], volume: 3, pause: 340 },
    { say: 'וְאֶתְּנָה גוֹיִם', how: 'Fuller', speed: -25, pitch: [0.2, 0.3, -0.9], volume: 5, pause: 150 },
    { say: 'נַחֲלָתֶךָ', how: 'Comes down', speed: -24, pitch: [0, -0.3, -1.6], volume: 0, pause: 500 },
    { say: 'וַאֲחֻזָּתְךָ', how: 'Fuller again', speed: -26, pitch: [0.3, 0, -2.2], volume: 4, pause: 170 },
    { say: 'אַפְסֵי־אָרֶץ', how: 'Slow and wide: to the ends of the earth', speed: -29, pitch: [0.1, 0, -1.6], volume: 4, pause: 0 },
  ],
  'Psalm 2:9': [
    { say: 'תְּרֹעֵם בְּשֵׁבֶט בַּרְזֶל', how: 'Hard and loud: iron', speed: -26, pitch: [0.2, 0.2, -1.2], volume: 14, pause: 500 },
    { say: 'כִּכְלִי יוֹצֵר', how: 'Lighter, for the clay', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 190 },
    { say: 'תְּנַפְּצֵם', how: 'Slow and hard: it shatters', speed: -29, pitch: [0, -0.2, -1.8], volume: 13, pause: 0 },
  ],
  'Psalm 2:10': [
    { say: 'וְעַתָּה', how: 'Slow: now, listen', speed: -28, pitch: [0, 0, -1], volume: 3, pause: 300 },
    { say: 'מְלָכִים הַשְׂכִּילוּ', how: 'Firm: a warning to kings', speed: -26, pitch: [0.2, 0.2, -1.2], volume: 9, pause: 520 },
    { say: 'הִוָּסְרוּ שֹׁפְטֵי אָרֶץ', how: 'Firm, and comes down', speed: -27, pitch: [0, -0.2, -1.6], volume: 6, pause: 0 },
  ],
  'Psalm 2:11': [
    { say: 'עִבְדוּ אֶת־יְהוָה בְּיִרְאָה', how: 'Slow and full of awe', speed: -28, pitch: [0, 0, -1.4], volume: 3, pause: 520 },
    { say: 'וְגִילוּ בִּרְעָדָה', how: 'Glad, but quieter: with trembling', speed: -28, pitch: [0, -0.2, -1.7], volume: -3, pause: 0 },
  ],
  'Psalm 2:12': [
    { say: 'נַשְּׁקוּ־בַר', how: 'Firm: a command', speed: -27, pitch: [0.2, 0.2, -1.1], volume: 9, pause: 280 },
    { say: 'פֶּן־יֶאֱנַף', how: 'Lower: the warning', speed: -20, pitch: [0, -0.1, -1.4], volume: 0, pause: 150 },
    { say: 'וְתֹאבְדוּ דֶרֶךְ', how: 'Lower still, for the way that’s lost', speed: -26, pitch: [-0.9, -1.2, -2], volume: -9, pause: 380 },
    { say: 'כִּי־יִבְעַר כִּמְעַט אַפּוֹ', how: 'Stern, then a long wait', speed: -26, pitch: [0, -0.2, -1.5], volume: 7, pause: 700 },
    { say: 'אַשְׁרֵי כָּל־חוֹסֵי בוֹ', how: 'Slow and warm: a blessing, to close', speed: -29, pitch: [0.1, 0.1, -1.8], volume: 4, pause: 0 },
  ],
};
