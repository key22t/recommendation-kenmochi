let videos = [];
//メンバーシップ動画
let membershipVideos = [];

//動画IDごとの視聴回数
let viewCounts = {};

// 視聴回数を保存する
function saveViewCounts() {

    // 視聴回数を保存
    localStorage.setItem(
        "viewCounts",
        JSON.stringify(viewCounts)
    );

    // 取得日時を保存
    const now = new Date();

    localStorage.setItem(
        "viewCountsUpdatedAt",
        now.toISOString()
    );

}

// 保存した視聴回数を復元する
function loadSavedViewCounts() {

    const savedCounts =
        localStorage.getItem("viewCounts");

    if (!savedCounts) {
        return;
    }

    viewCounts = JSON.parse(savedCounts);

    // 通常動画に視聴回数を割り当てる
    videos.forEach(video => {
        video.viewCount =
            viewCounts[video.videoId] || 0;
    });

    // メンバーシップ動画に視聴回数を割り当てる
    membershipVideos.forEach(video => {
        video.viewCount =
            viewCounts[video.videoId] || 0;
    });

    // メンバーシップ動画の表示条件を復元する
    showMembershipVideos =
        membershipVideos.some(video => {
            return (viewCounts[video.videoId] || 0) > 0;
        });

}

// 再生履歴の取得日時を表示する
function displayHistoryStatus() {

    const status =
        document.getElementById("history-status");

    const savedDate =
        localStorage.getItem("viewCountsUpdatedAt");

    if (!savedDate) {

        status.textContent = "";

        return;

    }

    const date = new Date(savedDate);

    const formattedDate =
        date.getFullYear() + "/" +
        String(date.getMonth() + 1).padStart(2, "0") + "/" +
        String(date.getDate()).padStart(2, "0") + " " +
        String(date.getHours()).padStart(2, "0") + ":" +
        String(date.getMinutes()).padStart(2, "0");

    status.textContent =
        `再生履歴読み込み済み（取得日時：${formattedDate}）`;

}

//メンバーシップ動画を表示するか
let showMembershipVideos = false;

//配信アーカイブだけを表示するかどうか
let liveArchiveOnly=false;

let currentSearch = "";
let currentSort = "random";
let currentGenres = [];
let currentDurations = [];
let currentYears = [];

const durationLabels = {

    under30: "30分未満",
    around1: "1時間程度",
    around2: "2時間程度",
    around3: "3時間程度",
    long: "3時間以上"

};

function formatDuration(seconds) {

    const hours =
        Math.floor(seconds / 3600);

    const minutes =
        Math.floor(
            (seconds % 3600) / 60
        );

    return `${hours}時間${minutes}分`;
}

function displayVideos(videoData) {

    const videoList =
        document.getElementById("video-list");

    videoList.innerHTML = "";

    for (const video of videoData) {

        const card =
            document.createElement("div");

        card.classList.add("card");

        // サムネイル
        const thumbnail = document.createElement("img");

        thumbnail.src = video.thumbnail;
        thumbnail.classList.add("thumbnail");

        card.appendChild(thumbnail);

        // 動画情報
        const info =
            document.createElement("div");

        const title =
            document.createElement("div");

        title.textContent = video.title;
        title.classList.add("video-title");

        const duration =
            document.createElement("div");

        duration.textContent =
            formatDuration(video.duration);

        const date =
            document.createElement("div");

        date.textContent =
            video.publishedAt.split(" ")[0];

        // 視聴回数
        const viewCount =
            document.createElement("div");

        viewCount.textContent =
            `視聴回数：${(video.viewCount || 0).toLocaleString()}回`;

        info.appendChild(title);
        info.appendChild(duration);
        info.appendChild(date);
        info.appendChild(viewCount);

        card.appendChild(info);

        card.style.cursor = "pointer";

        card.onmouseover = () => {
            card.style.background = "#f5f5f5";
        };

        card.onmouseout = () => {
            card.style.background = "white";
        };

        videoList.appendChild(card);

        card.onclick = () => {
            window.open(
                `https://www.youtube.com/watch?v=${video.videoId}`,
                "_blank"
            );
        };
    }
}

function hideIntroduce(){

    const introduce =
        document.getElementById("introduce");

    if(introduce){

        introduce.style.display = "none";

    }

}

function updateDisplay() {

    console.log(currentSort);

    let result =
        [...videos];

    // メンバーシップ動画の再生が確認できた場合
    // 登録されているメンバーシップ動画をすべて追加
    if (showMembershipVideos) {

        result.push(...membershipVideos);

    }
    // 生放送アーカイブのみ表示
    if (liveArchiveOnly) {

        result =
            result.filter(video =>
                video.isLiveArchive === true
            );

    }

    // ジャンルで絞り込み
    if (currentGenres.length > 0) {

        result =
        result.filter(video =>
            currentGenres.includes(video.genre)
        );

    }

    // 動画の長さで絞り込み
    if (currentDurations.length > 0) {

        result =
        result.filter(video => {

            const duration =
                video.duration;

            return currentDurations.some(type => {

                if (type === "under30") {
                    return duration < 1800;
                }

                if (type === "around1") {
                    return duration >= 1800 &&
                        duration < 5400;
                }

                if (type === "around2") {
                    return duration >= 5400 &&
                        duration < 9000;
                }

                if (type === "around3") {
                    return duration >= 9000 &&
                        duration < 12600;
                }

                if (type === "long") {
                    return duration >= 12600;
                }

            });

        });

    }

    // 並び替え
    if (currentSort === "random") {

        result.sort(() => Math.random() - 0.5);

    } else if (currentSort === "new") {

        result.sort(
            (a, b) =>
                new Date(b.publishedAt) -
                new Date(a.publishedAt)
        );

    } else if (currentSort === "old") {

        result.sort(
            (a, b) =>
                new Date(a.publishedAt) -
                new Date(b.publishedAt)
        );

    } else if (currentSort === "short") {

        result.sort(
            (a, b) =>
                a.duration - b.duration
        );

    } else if (currentSort === "long") {

        result.sort(
            (a, b) =>
                b.duration - a.duration
        );

    } else if (currentSort === "views") {

        result.sort(
            (a, b) =>
                (b.viewCount || 0) - (a.viewCount || 0)
        );

    }

    // 検索
    if (currentSearch !== "") {

        result = result.filter(video =>
            video.title.toLowerCase().includes(
                currentSearch.toLowerCase()
            )
        );

    }

    // 年代で絞り込み
    if (currentYears.length > 0) {

        result = result.filter(video => {

            const year =
                video.publishedAt.slice(0, 4);

            return currentYears.includes(year);

        });

    }

    displayVideos(result);
}

async function loadVideos() {

    // 通常動画を読み込む
    const response =
        await fetch("videos.json");

    videos =
        await response.json();

    // メンバーシップ動画を読み込む
    const membershipResponse =
        await fetch("membership-videos.json");

    membershipVideos =
        await membershipResponse.json();

    //保存済みの視聴回数を復元
    loadSavedViewCounts();
    displayHistoryStatus();

    currentYears =
    Array.from(
        document.querySelectorAll(
            "#year-dropdown input:checked"
        )
    )
    .map(x => x.value);

    updateYearButton();

    updateDisplay();
}

const sortDropdown =
document.getElementById("sort-dropdown");


const sortButton =
sortDropdown.querySelector(".filter-button");

function setupDropdown(id){

    const dropdown =
    document.getElementById(id);

    const button =
    dropdown.querySelector(".filter-button");

    const menu =
        dropdown.querySelector(".dropdown-menu");

    menu.addEventListener("click", (e) => {

        e.stopPropagation();

    });

    button.onclick = (e) => {

        e.stopPropagation();


        document
        .querySelectorAll(".dropdown")
        .forEach(other => {

            if(other !== dropdown){

                other.classList.remove("active");

            }

        });


        dropdown.classList.toggle("active");

    };
}

setupDropdown("sort-dropdown");
setupDropdown("genre-dropdown");
setupDropdown("duration-dropdown");
setupDropdown("year-dropdown");


sortDropdown
.querySelectorAll(".dropdown-item")
.forEach(item => {


    item.onclick = () => {

        hideIntroduce();

        currentSort =
        item.dataset.value;


        sortButton.innerHTML =
        `
        ${item.textContent}
        <span>▼</span>
        `;


        sortDropdown.classList.remove("active");


        updateDisplay();

    };

});

function updateGenreButton() {

    const button =
        document.querySelector(
            "#genre-dropdown .filter-button"
        );

    if (currentGenres.length === 0) {

        button.innerHTML =
            "ジャンル <span>▼</span>";

    } else if (currentGenres.length <= 2) {

        button.innerHTML =
            currentGenres.join(" / ")
            + " <span>▼</span>";

    } else {

        button.innerHTML =
            `${currentGenres.length}件選択 <span>▼</span>`;
    }
}

function updateDurationButton() {

    const button =
        document.querySelector(
            "#duration-dropdown .filter-button"
        );

    if (currentDurations.length === 0) {

        button.innerHTML =
            "動画時間 <span>▼</span>";

    } else if (currentDurations.length <= 2) {

        button.innerHTML =
            currentDurations
                .map(x => durationLabels[x])
                .join(" / ")
            + " <span>▼</span>";

    } else {

        button.innerHTML =
            `${currentDurations.length}件選択 <span>▼</span>`;
    }
}

function updateYearButton() {

    const button =
        document.querySelector(
            "#year-dropdown .filter-button"
        );

    if(currentYears.length === 9){

        button.innerHTML =
        "投稿年（全期間） <span>▼</span>";

    }
    else if (currentYears.length === 0) {

        button.innerHTML =
            "投稿年 <span>▼</span>";

    } else if (currentYears.length <= 2) {

        button.innerHTML =
            [...currentYears]
            .sort((a,b)=>Number(a)-Number(b))
            .join(" / ")
            + " <span>▼</span>";

    } else {

        button.innerHTML =
            `${currentYears.length}件選択 <span>▼</span>`;
    }
}

document
.querySelectorAll("#genre-dropdown input")
.forEach(box=>{


box.onchange = ()=>{

    hideIntroduce();

    currentGenres =
    Array.from(
        document.querySelectorAll(
            "#genre-dropdown input:checked"
        )
    )
    .map(x=>x.value);

    updateGenreButton();

    updateDisplay();

};


});
document
.querySelectorAll("#duration-dropdown input")
.forEach(box=>{


box.onchange = ()=>{

    hideIntroduce();

    currentDurations =
    Array.from(
        document.querySelectorAll(
            "#duration-dropdown input:checked"
        )
    )
    .map(x=>x.value);

    updateDurationButton();

    updateDisplay();

};


document
.querySelectorAll("#year-dropdown input")
.forEach(box=>{

    box.onchange = ()=>{

        hideIntroduce();

        currentYears =
        Array.from(
            document.querySelectorAll(
                "#year-dropdown input:checked"
            )
        )
        .map(x=>x.value);

        updateYearButton();

        updateDisplay();

    };

});

});

window.addEventListener("load", () => {

    document
    .querySelectorAll(
        "#genre-dropdown input, #duration-dropdown input"
    )
    .forEach(box => {

        box.checked = false;

    });

});

loadVideos();

document
.getElementById("search-button")
.addEventListener("click", function () {

    hideIntroduce();

    currentSearch =
        document.getElementById("search-input").value;

    updateDisplay();
});
document
    .getElementById("search-input")
    .addEventListener("keydown", function (e) {

        if (e.key === "Enter") {

            hideIntroduce();

            currentSearch = this.value;
            updateDisplay();

        }
    });
document.addEventListener("click", () => {

    document
        .querySelectorAll(".dropdown")
        .forEach(dropdown => {

            dropdown.classList.remove("active");

        });

});

// ZIPファイルの読み込み
document
.getElementById("history-zip")
.addEventListener("change", async function () {

    const file = this.files[0];

    const status =
        document.getElementById("history-status");

    const importLabel =
        document.querySelector(
            'label[for="history-zip"]'
        );

    if (!file) {
        return;
    }

    // 読み込み中の表示に変更
    importLabel.textContent = "読み込み中...";
    importLabel.style.pointerEvents = "none";
    importLabel.style.opacity = "0.6";

    status.textContent =
        "ZIPファイルを展開しています...";

    try {

        // ZIPファイルを展開
        const zip = await JSZip.loadAsync(file);

        // マイアクティビティのJSONを探す
        const jsonFiles =
            Object.keys(zip.files).filter(path => {

                if (zip.files[path].dir) {
                    return false;
                }

                const filename =
                    path.split("/").pop().toLowerCase();

                return (
                    filename === "マイアクティビティ.json" ||
                    filename === "my activity.json"
                );

            });

        if (jsonFiles.length === 0) {

            throw new Error(
                "マイアクティビティのJSONが見つかりませんでした。"
            );

        }

        // YouTubeフォルダ内のファイルを優先
        const jsonPath =
            jsonFiles.find(path =>
                path.toLowerCase().includes("youtube")
            ) || jsonFiles[0];

        status.textContent =
            "再生履歴を解析しています...";

        // JSONファイルを読み込む
        const jsonText =
            await zip.file(jsonPath).async("string");

        const activityData =
            JSON.parse(jsonText);

        if (!Array.isArray(activityData)) {

            throw new Error(
                "JSONの形式が想定と異なります。"
            );

        }

        // YouTubeの再生履歴だけを抽出
        const watchHistory =
            activityData.filter(activity => {

                return (
                    Array.isArray(activity.activityControls) &&
                    activity.activityControls.includes(
                        "YouTube の再生履歴"
                    )
                );

            });

        // 新しい集計結果を一時保存する
        const newViewCounts = {};

        // アプリに登録されている動画IDだけを集計対象にする
        const targetVideoIds = new Set([
            ...videos.map(video => video.videoId),
            ...membershipVideos.map(video => video.videoId)
        ]);

        let matchedCount = 0;

        // 再生履歴を確認
        for (const activity of watchHistory) {

            if (!activity.titleUrl) continue;

            try {

                const url = new URL(activity.titleUrl);

                let videoId = url.searchParams.get("v");

                if (!videoId && url.hostname === "youtu.be") {
                    videoId = url.pathname.slice(1);
                }

                if (!videoId) {
                    const match = url.pathname.match(
                        /^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})/
                    );

                    if (match) {
                        videoId = match[1];
                    }
                }

                // 動画IDが取得できなければ無視
                if (!videoId) continue;

                // 対象チャンネルの動画でなければ無視
                if (!targetVideoIds.has(videoId)) continue;

                // 新しい集計結果に加算
                newViewCounts[videoId] =
                    (newViewCounts[videoId] || 0) + 1;

                matchedCount++;

            } catch (error) {
                continue;
            }
        }

        // ここまで正常に処理できた場合のみ既存データを更新
        viewCounts = newViewCounts;

        // 通常動画に視聴回数を割り当てる
        videos.forEach(video => {
            video.viewCount =
                viewCounts[video.videoId] || 0;
        });

        // メンバーシップ動画にも視聴回数を割り当てる
        membershipVideos.forEach(video => {
            video.viewCount =
                viewCounts[video.videoId] || 0;
        });

        // メンバーシップ動画の再生が1件でもあるか確認
        showMembershipVideos =
            membershipVideos.some(video => {
                return (
                    (viewCounts[video.videoId] || 0) > 0
                );
            });

        // 視聴回数をブラウザに保存
        saveViewCounts();

        // 動画一覧を更新
        updateDisplay();

        // 集計された動画の種類数
        const uniqueVideoCount =
            Object.keys(viewCounts).length;

        // 集計完了メッセージ
        const completionMessage =
            `集計完了：対象動画の再生 ${matchedCount.toLocaleString()}回、` +
            `${uniqueVideoCount.toLocaleString()}種類の動画を確認しました。`;

        // コンソールに結果を表示
        console.log("読み込んだJSON:", jsonPath);
        console.log("JSON全体の件数:", activityData.length);
        console.log("YouTube再生履歴の件数:", watchHistory.length);
        console.log("対象動画数:", targetVideoIds.size);
        console.log(completionMessage);
        console.log(
            "視聴回数の集計結果:",
            Object.entries(viewCounts).slice(0, 10)
        );

        // 取得日時を含む状態表示に更新
        displayHistoryStatus();

    } catch (error) {

        console.error(error);

        status.textContent =
            "読み込みに失敗しました。以前の保存データは維持されています。";

    } finally {

        // ボタンを元に戻す
        importLabel.textContent =
            "YouTubeの再生履歴を読み込む（ZIP）";

        importLabel.style.pointerEvents = "auto";
        importLabel.style.opacity = "1";

        // 同じZIPを再選択できるようにする
        document.getElementById("history-zip").value = "";

    }

});

// 生放送アーカイブのみ表示する設定
document
.getElementById("live-archive-only")
.addEventListener("change", function () {

    liveArchiveOnly = this.checked;

    updateDisplay();

});

// 再生履歴のリセット
document
.getElementById("reset-history")
.addEventListener("click", function () {

    const confirmed = confirm(
        "保存されている再生履歴をリセットしますか？\n" +
        "視聴回数と取得日時が削除されます。"
    );

    if (!confirmed) {
        return;
    }

    // 保存データを削除
    localStorage.removeItem("viewCounts");
    localStorage.removeItem("viewCountsUpdatedAt");

    // 視聴回数を初期化
    viewCounts = {};

    videos.forEach(video => {
        video.viewCount = 0;
    });

    membershipVideos.forEach(video => {
        video.viewCount = 0;
    });

    // メンバーシップ動画を非表示にする
    showMembershipVideos = false;

    // ファイル選択欄をリセット
    document.getElementById("history-zip").value = "";

    // 表示を更新
    displayHistoryStatus();
    updateDisplay();

});