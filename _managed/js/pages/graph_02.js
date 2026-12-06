// 案件78 / 2026-12-05 / 製品HTMLの正解率操作・系列だけを変更する表示設定。
// createGraphDisplaySettings: 現行製品テンプレートを厳密な置換で変換。想定外は停止。
"use strict";
window.createGraphDisplaySettings = function (source) {
  //置換対象と件数の一致を確認し、製品テンプレートの変化を見逃さない。
  let changes = [];
  let replaceExact = function (before, after, count = 1) {
    let actual = source.split(before).length - 1;
    //製品ソースが想定と異なる場合は停止
    if (actual !== count) throw new Error("表示設定変換の一致件数が不正: " + before.slice(0, 70) + " / " + actual);
    source = source.split(before).join(after);
    changes.push({ marker: before.slice(0, 70), count: actual });
  };

  //選択肢は製品と同じ値・初期値。既存描画関数はvalue属性を介して利用する。
  let createRadioGroup = function (id, label, options, selected) {
    let choices = options.map(([value, text]) => '<label><input type="radio" id="' + id + '_' + value + '" name="' + id + 'Choice" value="' + value + '"' + (value === selected ? ' checked' : '') + '> ' + text + '</label>').join('');
    return '<div id="' + id + '" class="sampleRadioGroup" role="radiogroup" aria-labelledby="' + id + 'Label"><span id="' + id + 'Label">' + label + '</span><div class="sampleChoices">' + choices + '</div></div>';
  };

  //表示設定を折りたたみ可能にする。他のcontrolsは変更しない。
  replaceExact('<div class="controls">\n<label>本数表示', '<details id="graphSettings" open><summary><strong id="settingsToggleText">表示設定を閉じる</strong><span id="settingsSelection"></span></summary><div class="controls">\n<label>本数表示');
  replaceExact('</div>\n<div class="card summary">', '</div></details>\n<div class="card summary">');
  replaceExact('</head>', '<link rel="stylesheet" href="_managed/css/pages/graph_settings.css"></head>');
  replaceExact('<label>本数表示 <select id="entryStyle"><option value="bar" selected>棒グラフ</option><option value="line">折れ線グラフ</option></select></label>', createRadioGroup('entryStyle', '本数表示', [['bar','棒グラフ'],['line','折れ線グラフ']], 'bar'));
  replaceExact('<label>評価期間 <select id="horizon"><option value="5">5D</option><option value="10" selected>10D</option><option value="20">20D</option></select></label>', createRadioGroup('horizon', '評価期間', [['5','5D'],['10','10D'],['20','20D']], '10'));
  replaceExact('<label>表示期間 <select id="displayRange"><option value="all" selected>全期間</option><option value="60">直近5年</option><option value="36">直近3年</option><option value="24">直近24か月</option><option value="12">直近12か月</option></select></label>', createRadioGroup('displayRange', '表示期間', [['all','全期間'],['60','直近5年'],['36','直近3年'],['24','直近24か月'],['12','直近12か月']], 'all'));

  //正解率は従来の3選択肢を保持。
  replaceExact('<label>勝率表示 <select id="winMode"><option value="cumulative" selected>基準月からの累積勝率</option><option value="monthly">単月勝率</option></select></label>',
    '<div id="winMode" class="sampleRadioGroup" role="radiogroup" aria-labelledby="winModeLabel"><span id="winModeLabel">正解率表示</span><div class="sampleChoices"><label><input id="rateCumulative" type="radio" name="winRateMode" value="cumulative" checked> 累積</label><label><input id="rateMonthly" type="radio" name="winRateMode" value="monthly"> 月ごと</label><label><input id="rateRolling" type="radio" name="winRateMode" value="rolling"> 3か月平均</label><label><input id="rateHalfYear" type="radio" name="winRateMode" value="halfyear"> 半年平均</label><label><input id="rateYear" type="radio" name="winRateMode" value="year"> 1年平均</label></div></div>');

  //既存drawのイベントをそのまま利用するため、選択valueを先に同期。
  replaceExact("const entryStyle=", `
const settingsPanel=document.getElementById('graphSettings');
function updateSettingsSelection(){
  const selected=['entryStyle','winMode','horizon','displayRange'].map(id=>document.getElementById(id).querySelector('input:checked').parentElement.textContent.trim());
  const base=document.getElementById('baseMonth').value;
  document.getElementById('settingsSelection').textContent=selected.join(' ・ ')+(base?' ・ 基準月 '+base:'');
  document.getElementById('settingsToggleText').textContent=settingsPanel.open?'表示設定を閉じる':'表示設定を開く';
}
for(const id of ['entryStyle','winMode','horizon','displayRange']){
  const group=document.getElementById(id);
  Object.defineProperty(group,'value',{
    get(){return group.querySelector('input:checked').value},
    set(value){for(const radio of group.querySelectorAll('input'))radio.checked=radio.value===String(value)}
  });
  group.addEventListener('change',updateSettingsSelection);
}
document.getElementById('baseMonth').addEventListener('change',updateSettingsSelection);
settingsPanel.addEventListener('toggle',updateSettingsSelection);
const entryStyle=`);
  replaceExact("window.addEventListener('resize',draw);draw();", "window.addEventListener('resize',draw);draw();updateSettingsSelection();");

  //当月と前2暦月の正解・評価件数を合算。データ開始後2月は欠損。
  replaceExact("    const monthly=e>0?w/e*100:null;", "    const monthly=e>0?w/e*100:null;\n    const rollingRows=DATA.slice(Math.max(0,i-2),i+1);\n    const rollingWins=rollingRows.reduce((sum,row)=>sum+Number(row['w'+h]||0),0);\n    const rollingEval=rollingRows.reduce((sum,row)=>sum+Number(row['e'+h]||0),0);\n    const rolling=i>=2&&rollingEval>0?rollingWins/rollingEval*100:null;\n    const halfRows=DATA.slice(Math.max(0,i-5),i+1),yearRows=DATA.slice(Math.max(0,i-11),i+1);\n    const halfyearWins=halfRows.reduce((sum,row)=>sum+Number(row['w'+h]||0),0),halfyearEval=halfRows.reduce((sum,row)=>sum+Number(row['e'+h]||0),0);\n    const yearWins=yearRows.reduce((sum,row)=>sum+Number(row['w'+h]||0),0),yearEval=yearRows.reduce((sum,row)=>sum+Number(row['e'+h]||0),0);\n    const halfyear=i>=5&&halfyearEval>0?halfyearWins/halfyearEval*100:null,year=i>=11&&yearEval>0?yearWins/yearEval*100:null;");
  replaceExact("return {...r,w,e,monthly,cumulative,cumWins:wins,cumEval:evals,monthlyReturn,assetIndex};", "return {...r,w,e,monthly,cumulative,rolling,rollingWins,rollingEval,halfyear,halfyearWins,halfyearEval,year,yearWins,yearEval,cumWins:wins,cumEval:evals,monthlyReturn,assetIndex};");
  replaceExact("mode==='cumulative'?r.cumulative:r.monthly", "r[mode]", 2);
  replaceExact("if(v==null)return;const xx=x(i)", "if(v==null){started=false;return}const xx=x(i)");
  replaceExact("mode==='cumulative'?last.r.cumWins:last.r.w", "mode==='cumulative'?last.r.cumWins:['rolling','halfyear','year'].includes(mode)?last.r[mode+'Wins']:last.r.w");
  replaceExact("mode==='cumulative'?last.r.cumEval:last.r.e", "mode==='cumulative'?last.r.cumEval:['rolling','halfyear','year'].includes(mode)?last.r[mode+'Eval']:last.r.e");
  replaceExact("mode==='cumulative'?r.cumWins:r.w", "mode==='cumulative'?r.cumWins:['rolling','halfyear','year'].includes(mode)?r[mode+'Wins']:r.w");
  replaceExact("mode==='cumulative'?r.cumEval:r.e", "mode==='cumulative'?r.cumEval:['rolling','halfyear','year'].includes(mode)?r[mode+'Eval']:r.e");
  replaceExact("(mode==='cumulative'?baseMonth.value:'単月')", "(mode==='cumulative'?baseMonth.value:({rolling:'3か月平均',halfyear:'半年平均',year:'1年平均'}[mode]||'月ごと'))");
  replaceExact("(mode==='cumulative'?'累積勝率: ':'単月勝率: ')", "(mode==='cumulative'?'累積正解率: ':({rolling:'3か月平均',halfyear:'半年平均',year:'1年平均'}[mode]||'月ごと')+'正解率: ')");
  replaceExact("単月勝率を選択した場合、基準月は計算に使用しません。", "月ごと・移動平均では基準月を計算に使用しません。3か月・半年・1年平均は当月を含む直近3・6・12暦月の合計正解件数÷合計評価件数で計算します（件数加重）。必要月数が揃う前と評価件数0件の区間は欠損です。");

  //製品と同じ全グラフ・損益表・掛け金操作・戻るリンクを保持。
  window.graphDisplaySettingsChanges = changes;
  return source;
};


(async function () {
  "use strict";
  const query = new URLSearchParams(window.location.search);
  const dataset = query.get("dataset") || "02_nikkei_225_all";
  const subject = query.get("subject") || "s-0c5d25b829768750";
  if (!/^[A-Za-z0-9_.-]+$/.test(dataset) || !/^(?:[chpst]|or)-[0-9a-f]{16}$/.test(subject)) {
    throw new Error("許可されていないグラフ指定です。");
  }
  const templateSubject = subject.startsWith("or-") || subject.startsWith("c-")
    ? "s-0c5d25b829768750"
    : subject;

  async function selectJson(pathValue, message) {
    const response = await fetch(pathValue, {cache: "no-store"});
    if (!response.ok) {
      throw new Error(`${message}: ${response.status}`);
    }
    //明示された詳細packを可逆展開する場合
    if (pathValue.endsWith(".json.gz")) {
      if (typeof DecompressionStream !== "function") throw new Error("gzip表示に対応していません。");
      const decoded = new Response(response.body.pipeThrough(new DecompressionStream("gzip")));
      return decoded.json();
    }
    return response.json();
  }

  function replaceGraphConstant(html, startMarker, endMarker, value) {
    const startIndex = html.indexOf(startMarker);
    const endIndex = html.indexOf(endMarker, startIndex + startMarker.length);
    if (startIndex < 0 || endIndex < 0) {
      throw new Error(`グラフ定数を更新できません: ${startMarker}`);
    }
    return html.slice(0, startIndex)
      + startMarker
      + JSON.stringify(value)
      + ";"
      + html.slice(endIndex);
  }

  function selectMonthly(monthly, key, index, fallbackValue) {
    const values = monthly[key];
    return Array.isArray(values) && index < values.length
      ? values[index]
      : fallbackValue;
  }

  function createGraphRows(months, monthly) {
    return months.map((month, index) => ({
      month,
      entries: selectMonthly(monthly, "entries", index, 0),
      e5: selectMonthly(monthly, "e5", index, 0),
      w5: selectMonthly(monthly, "w5", index, 0),
      re5: selectMonthly(monthly, "e5", index, 0),
      r5: selectMonthly(monthly, "r5", index, null),
      maxConcurrent5d: selectMonthly(monthly, "maxConcurrent5d", index, 0),
      profitRate5d: selectMonthly(monthly, "profitRate5d", index, null),
      lossRate5d: selectMonthly(monthly, "lossRate5d", index, null),
      e10: selectMonthly(monthly, "e10", index, 0),
      w10: selectMonthly(monthly, "w10", index, 0),
      re10: selectMonthly(monthly, "e10", index, 0),
      r10: selectMonthly(monthly, "r10", index, null),
      maxConcurrent10d: selectMonthly(monthly, "maxConcurrent10d", index, 0),
      profitRate10d: selectMonthly(monthly, "profitRate10d", index, null),
      lossRate10d: selectMonthly(monthly, "lossRate10d", index, null),
      e20: selectMonthly(monthly, "e20", index, 0),
      w20: selectMonthly(monthly, "w20", index, 0),
      re20: selectMonthly(monthly, "e20", index, 0),
      r20: selectMonthly(monthly, "r20", index, null),
      maxConcurrent20d: selectMonthly(monthly, "maxConcurrent20d", index, 0),
      profitRate20d: selectMonthly(monthly, "profitRate20d", index, null),
      lossRate20d: selectMonthly(monthly, "lossRate20d", index, null)
    }));
  }

  const catalog = await selectJson("data/catalog.json", "表示カタログを取得できません");
  const validDataset = Array.isArray(catalog.datasets) && catalog.datasets.includes(dataset);
  const calculatedPath = catalog.calculatedPaths?.[dataset];
  const validCalculatedPath = typeof calculatedPath === "string"
    && /^calculated\/datasets\/[A-Za-z0-9_.-]+\/calculated\.json$/.test(calculatedPath);
  if (!validDataset || (calculatedPath != null && !validCalculatedPath)) {
    throw new Error("グラフ対象データセットが不正です。");
  }

  const templateDataset = catalog.defaultDataset;
  if (!/^[A-Za-z0-9_.-]+$/.test(templateDataset || "")) {
    throw new Error("グラフテンプレート指定が不正です。");
  }

  // [T77114] 選択条件の16条件packだけを取得し、全期間JSONを読み込まない。
  let calculated = null;
  if (validCalculatedPath) {
    const displayRoot = `data/display/${dataset}/`;
    const manifest = await selectJson(`${displayRoot}manifest.json`, "表示manifestを取得できません");
    const key = manifest.subjects?.[subject];
    if (manifest.runId !== catalog.runId || manifest.dataset !== dataset
      || typeof key !== "string" || !/^subjects\/[0-9]{5}$/.test(key)) {
      throw new Error("選択条件の表示packが不正です。");
    }
    const payload = await selectJson(`${displayRoot}${key}.json.gz`, "選択条件のデータを取得できません");
    if (payload.runId !== catalog.runId || payload.dataset !== dataset
      || payload.sourceSha256 !== manifest.sourceSha256) {
      throw new Error("選択条件の表示runが一致しません。");
    }
    calculated = payload.data;
  }
  const calculatedConditions = [
    ...(Array.isArray(calculated?.conditions) ? calculated.conditions : []),
    ...(Array.isArray(calculated?.rankingConditions) ? calculated.rankingConditions : []),
    ...(Array.isArray(calculated?.orConditions) ? calculated.orConditions : []),
    ...(Array.isArray(calculated?.comparison?.conditions) ? calculated.comparison.conditions : [])
  ];
  const condition = calculatedConditions.find((item) => item.slug === subject) || null;

  const payload = await selectJson(
    `data/datasets/${templateDataset}/graphs/${templateSubject}.json`,
    "グラフテンプレートを取得できません"
  );
  const valid = payload.pageType === "graph"
    && payload.dataset === templateDataset
    && payload.subject === templateSubject
    && payload.templateVersion === "release.3.0.0"
    && typeof payload.html === "string";
  if (!valid) {
    throw new Error("グラフデータが不正です。");
  }

  let calculatedHtml = payload.html;
  if (condition) {
    if (!Array.isArray(calculated.months) || typeof condition.monthly !== "object") {
      throw new Error("月次グラフデータが不正です。");
    }
    calculatedHtml = replaceGraphConstant(
      calculatedHtml,
      "const DATA=",
      "const PROFITABILITY=",
      createGraphRows(calculated.months, condition.monthly)
    );
    calculatedHtml = replaceGraphConstant(
      calculatedHtml,
      "const PROFITABILITY=",
      "const entryStyle=",
      condition.profitability
    );
    const safeLabel = String(condition.label || condition.id || subject)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
    calculatedHtml = calculatedHtml
      .replace(new RegExp("<title>[^<]*</title>"), `<title>${safeLabel}</title>`)
      .replace(new RegExp("<h1>[^]*?</h1>"), `<h1>${safeLabel}</h1>`);
    //選択条件の説明・詳細導線を流用元templateから更新する。
    calculatedHtml = window.createGraphDisplaySettings(calculatedHtml);
    const graphDocument = new DOMParser().parseFromString(calculatedHtml, "text/html");
    const isOrCondition = Number(condition.orArity || condition.componentCount) >= 2;
    const conditionDescription = graphDocument.querySelector(".hero p");
    if (conditionDescription) {
      const typeLabel = isOrCondition
        ? `OR・${Number(condition.orArity || condition.componentCount)}条件`
        : ({single: "1因子", pair: "2因子", triple: "3因子"}[condition.conditionType] || "条件");
      conditionDescription.textContent = `${typeLabel} / ${condition.id} / 件数 ${Number(condition.count).toLocaleString("ja-JP")}`;
    }
    const detailLink = Array.from(graphDocument.querySelectorAll(".links a"))
      .find((link) => link.textContent.includes("詳細ページ"));
    if (detailLink) {
      const detailQuery = new URLSearchParams({dataset, subject, family: isOrCondition ? "or" : "factor"});
      detailLink.setAttribute("href", `${isOrCondition ? "or-condition" : "condition"}.html?${detailQuery}`);
    }
    const backLink = graphDocument.querySelector(".links a");
    if (backLink) {
      const backQuery = new URLSearchParams({dataset, family: isOrCondition ? "or" : "factor"});
      if (isOrCondition) backQuery.set("type", `or_${Number(condition.orArity || condition.componentCount)}`);
      backLink.setAttribute("href", `conditions.html?${backQuery}`);
    }
    calculatedHtml = "<!DOCTYPE html>" + graphDocument.documentElement.outerHTML;
  } else if (validCalculatedPath) {
    throw new Error("選択条件の月次グラフデータがありません。");
  } else if (dataset !== templateDataset) {
    throw new Error("選択データセットの月次グラフデータがありません。");
  }

  calculatedHtml = calculatedHtml.split(templateDataset).join(dataset);
  const runtimeMarkup = '<script src="_runtime/p2_page_runtime.js" defer><\/script>';
  const graphHtml = calculatedHtml.includes("p2_page_runtime.js")
    ? calculatedHtml
    : calculatedHtml.replace("</body>", runtimeMarkup + "</body>");
  document.open();
  document.write(graphHtml);
  document.close();
})().catch((error) => {
  const message = document.getElementById("graph-loading");
  document.documentElement.classList.remove("p2-runtime-loading");
  message.setAttribute("role", "alert");
  message.textContent = `グラフを表示できません: ${error.message}`;
  document.documentElement.dataset.p2RuntimeError = "true";
});
