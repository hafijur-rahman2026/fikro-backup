// One-time migration (2 Nov 2026): turn Chrome's "Save page as, complete" copy of Fikro v14.10
// (archive/Fikro.html) into a clean, editable source tree in site/.
// - Main inline CSS -> site/css/app.css, Hark CSS -> site/css/hark.css, main inline script -> site/js/app.js
// - The rendered DOM saved inside <body> is reset to a fresh-load shell (JS-rendered lists, counters
//   and greetings emptied; html classes/styles set by JS at runtime removed).
// - Absolute links to the live domain become relative; the Cloudflare analytics beacon is dropped.
// Usage: node tools/migrate-from-saved-page.js   (needs: npm i cheerio)
const fs = require("fs"), path = require("path");
const cheerio = require(process.env.CHEERIO || "cheerio");
const ROOT = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(ROOT, "archive/Fikro.html"), "utf8");
const lines = src.split("\n");
const find = (re, from = 0) => { for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i; throw new Error("not found " + re); };
// main CSS block = the 2nd <style> (after hark.css link), main script = the <script> right after </body> content
const harkLink = find(/<link rel="stylesheet" href="\.\/Fikro_files\/hark\.css">/);
const cssOpen = find(/^\s*<style>\s*$/, harkLink), cssClose = find(/^\s*<\/style>\s*$/, cssOpen);
const bodyOpen = find(/^\s*<body>\s*$/);
const jsOpen = find(/^\s*<script>\s*$/, bodyOpen), jsClose = find(/^\s*<\/script>\s*$/, jsOpen);
const css = lines.slice(cssOpen + 1, cssClose).join("\n") + "\n";
let js = lines.slice(jsOpen + 1, jsClose).join("\n") + "\n";
fs.writeFileSync(path.join(ROOT, "site/css/app.css"), css);
fs.writeFileSync(path.join(ROOT, "site/js/app.js"), js);
fs.copyFileSync(path.join(ROOT, "archive/Fikro_files/hark.css"), path.join(ROOT, "site/css/hark.css"));
fs.copyFileSync(path.join(ROOT, "archive/Fikro_files/icon-192-g.png"), path.join(ROOT, "site/icons/icon-192-g.png"));

let head = lines.slice(0, cssOpen).join("\n");
head = head.replace(/<!-- saved from url=[^>]*-->\n/, "")
  .replace(/<html[^>]*>/, '<html lang="en">')
  .replace(/https:\/\/fikro\.mdhafijurrahman\.com\//g, "")
  .replace(/\.\/Fikro_files\/hark\.css/g, "css/hark.css")
  .replace(/\.\/Fikro_files\/icon-192-g\.png/g, "icons/icon-192-g.png")
  .replace(/<meta http-equiv="Content-Type" content="text\/html; charset=UTF-8">/, '<meta charset="utf-8">');
head += '\n    <link rel="stylesheet" href="css/app.css">\n  </head>\n';

// Body: everything between <body> and the main <script>
let body = lines.slice(bodyOpen + 1, jsOpen).join("\n");
const $ = cheerio.load("<div id=__root>" + body + "</div>", { decodeEntities: false }, false);
// 1) lists and blocks the script renders from data
$("#ringTxt").text("0/0"); ["streak", "doneToday", "doneN"].forEach((id) => $("#" + id).text("0"));
["focusList", "overList", "todayList", "insights", "planStrip", "quickLinks", "doneList", "upGroups", "taskGroups", "planWrap", "notesWrap", "weekStats", "nudge", "heroStats", "capChips", "pinChips", "nextUp", "inboxChip"].forEach((id) => $("#" + id).empty());
// 2) counters / greeting / dates written with textContent
["greet", "greetSub", "todayDate", "focusN", "overN", "todayN", "upCount", "tasksCount", "planCount", "notesCount"].forEach((id) => $("#" + id).text(""));
// 3) runtime-only state: scene images, prayer/bill lines
$(".x-scenic__img, .x-bgfx__img").removeAttr("style").removeClass("is-on");
$("#deenLine").removeAttr("aria-label");
$("#billLine .x-deen__tx b, #billLine .x-deen__tx small").text("");
$("[data-id]").remove();
body = $("#__root").html()
  .replace(/https:\/\/fikro\.mdhafijurrahman\.com\//g, "")
  .replace(/\.\/Fikro_files\/icon-192-g\.png/g, "icons/icon-192-g.png");
const html = head + "  <body>\n" + body.replace(/^\n+/, "") + "\n    <script src=\"js/app.js\"></script>\n  </body>\n</html>\n";
fs.writeFileSync(path.join(ROOT, "site/index.html"), html);
console.log("ok", { css: css.length, js: js.length, html: html.length });
