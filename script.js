//Cloudeflare WorkerのURL
const API_BASE_URL="https://recommendation-api.teratera09-0827.workers.dev"

let videos=[];

let selectedCategory="";
let selectedVideos=[];
let selectedYear="";

let yearSelections={};
let recommendationComments={};
let recommendationName="";

let maxSelectedVideos=10;

//カテゴリ設定
const categories={
    year:{
        name:"年代",
        required:true,
        options:["2018","2019","2020","2021","2022","2023","2024","2025","2026"]
    }
};

//動画データ読み込み
async function loadVideos(){
    const response=await fetch("videos.json");
    videos=await response.json();
}

//ショート除外ボタン
document
    .getElementById("exclude-shorts")
    .addEventListener("change",()=>{
        if(selectedCategory==="year" && selectedYear!==""){
            showVideosByYear(selectedYear);
        }
        else if(selectedCategory==="all"){
            showAllVideos();
        }
    });

//年代カテゴリを選択
function selectYearCategory(){
    //カテゴリ切り替えの確認
    if(!switchCategory("year")){
        return;
    }

    //現在のカテゴリの選択内容を保存
    saveCurrentSelection();

    selectedCategory="year";

    const yearOptions=document.getElementById("year-options");
    const videoSelection=document.getElementById("video-selection");

    //動画一覧を閉じる
    videoSelection.classList.add("hidden");

    //既に表示されていたら閉じる
    if(!yearOptions.classList.contains("hidden")){
        yearOptions.classList.add("hidden");
        return;
    }

    //年ボタンを作る
    yearOptions.innerHTML="";

    categories.year.options.forEach(year=>{
        const button=document.createElement("button");

        button.textContent=`${year}年`;
        button.addEventListener("click",()=>{

            //現在の年の選択状態を保存
            if(selectedYear !== ""){
                yearSelections[selectedYear]=[...selectedVideos];
            }

            selectedYear=year;

            //新しく開く年の選択状態を読み込む
            selectedVideos=yearSelections[year]
                ?[...yearSelections[year]]
                :[];
            
            showVideosByYear(year);
        });

        yearOptions.appendChild(button);
    });

    yearOptions.classList.remove("hidden")
}

//全動画からおすすめを選択
function selectAllCategory(){
    //カテゴリ切り替えの確認
    if(!switchCategory("all")){
        return;
    }

    //現在のカテゴリの選択内容を保存
    saveCurrentSelection();

    selectedCategory="all";

    //年代の選択欄を閉じる
    document
        .getElementById("year-options")
        .classList.add("hidden");
    
    //全動画カテゴリの選択状態を読み込む
    selectedYear="";
    selectedVideos=yearSelections["all"]
        ? [...yearSelections["all"]]
        : [];

    showAllVideos();
}

//現在のカテゴリの選択内容を保存
function saveCurrentSelection(){
    if(selectedCategory==="year" && selectedYear!==""){
        yearSelections[selectedYear]=[...selectedVideos];
    }
    else if(selectedCategory==="all"){
        yearSelections["all"]=[...selectedVideos];
    }
}

//カテゴリを変更
function switchCategory(newCategory){
    //同じカテゴリが選択されている場合は何もしない
    if(selectedCategory===newCategory){
        return true;
    }
    //既に別のカテゴリを選択している場合は確認する
    if(selectedVideos.length>0||
        Object.values(yearSelections).some(videos=>videos.length>0)){
        const confirmed=confirm("カテゴリを変更すると、現在選択居ている動画とコメントがすべてリセットされます。\n変更してもよろしいですか？");
        
        //キャンセルされた場合は変更しない
        if(!confirmed){
            return false;
        }
    }

    //選択内容をリセット
    yearSelections={};
    selectedVideos=[];
    selectedYear="";
    recommendationComments={};
    //動画選択画面を閉じる
    document.getElementById("video-selection").classList.add("hidden");
    document.getElementById("year-options").classList.add("hidden");

    return true;
}

//表示対象の動画を取得
function getTargetVideos(){
    //ショート動画を除くかどうか
    const excludeShorts=
        document.getElementById("exclude-shorts").checked;

    //カテゴリに応じて動画を絞り込む
    return videos.filter(video=>{
        //年代カテゴリの場合、選択した年以外は除外
        if(selectedCategory==="year"){
            const videoYear=video.publishedAt.slice(0,4);

            if(videoYear!==selectedYear){
                return false;
            }
        }

        //ショート動画を除外する場合
        if(excludeShorts && video.genre==="ショート"){
            return false;
        }

        return true;
    });
}

//動画一覧を表示
function renderVideoList(targetVideos){
    const videoSelection=
        document.getElementById("video-selection");
    const videoList=
        document.getElementById("video-list");

    //以前の一覧を消す
    videoList.innerHTML="";

    //動画カードを作成
    targetVideos.forEach(video=>{
        const card=document.createElement("div");

        card.className="video-card";

        //選択済みの動画にはselectedクラスを付ける
        if(
            selectedVideos.some(
                selectedVideo=>
                    selectedVideo.videoId===video.videoId
            )
        ){
            card.classList.add("selected");
        }

        //動画情報を表示
        card.innerHTML=`
            <img src="${video.thumbnail}" alt="${video.title}">
            <div class="video-info">
                <h4>${video.title}</h4>
                <p>${video.publishedAt.slice(0,10)}</p>
            </div>
        `;

        //クリックで動画を選択・解除
        card.addEventListener("click",()=>{
            toggleVideoSelection(video,card);
        });

        videoList.appendChild(card);
    });

    //動画選択欄を表示
    videoSelection.classList.remove("hidden");

    //選択数を更新
    updateSelectionCount();
}

//全動画を表示
function showAllVideos(){
    const selectionTitle=
        document.getElementById("selection-title");

    selectionTitle.textContent="全動画からおすすめを選択";

    const targetVideos=getTargetVideos();

    renderVideoList(targetVideos);
}

//指定した年代の動画を表示
function showVideosByYear(year){
    const selectionTitle=
        document.getElementById("selection-title");

    selectionTitle.textContent=`${year}年のおすすめ動画`;

    const targetVideos=getTargetVideos();

    renderVideoList(targetVideos);
}

//動画を選択/選択解除
function toggleVideoSelection(video,card){
    const index=
    selectedVideos.findIndex(
        selectedVideo=>selectedVideo.videoId==video.videoId
    );

    //既に選択されている場合
    if(index !== -1){
        selectedVideos.splice(index,1);
        delete recommendationComments[video.videoId];
        card.classList.remove("selected");
    }
    //まだ選択されていない場合
    else{
        if(selectedVideos.length>=maxSelectedVideos){
            alert("選択できる動画は最大10本までです。")
            return;
        }

        selectedVideos.push(video);

        if(!recommendationComments[video.videoId]){
            recommendationComments[video.videoId]="";
        }

        card.classList.add("selected");
    }

    updateSelectionCount();
}

//選択数を更新
function updateSelectionCount(){
    const count=document.getElementById("fixed-selection-count");
    count.textContent=`選択:${selectedVideos.length}/${maxSelectedVideos}本`;
    const previewButton=document.getElementById("fixed-preview-button");
    previewButton.disabled=selectedVideos.length===0;
}

//選択した動画のプレビューを表示
function showPreview(){
    //現在のカテゴリの選択内容を保存
    saveCurrentSelection();

    const videoSelection=document.getElementById("video-selection");
    const previewScreen=document.getElementById("preview-screen");
    const selectedVideoList=document.getElementById("selected-video-list");

    selectedVideoList.innerHTML="";

    //カテゴリごとに表示する動画をまとめる
    const selectionEntries=Object.entries(yearSelections)
        .filter(([key,yearVideos])=>{
            return Array.isArray(yearVideos) && yearVideos.length>0;
        })
        .sort(([keyA],[keyB])=>{
            //全動画カテゴリは先頭に表示
            if(keyA==="all") return -1;
            if(keyB==="all") return 1;

            return Number(keyA)-Number(keyB);
        });

    selectionEntries.forEach(([key,yearVideos])=>{
        //カテゴリの見出し
        const yearTitle=document.createElement("h3");

        const nameInput=document.createElement("input");
        nameInput.type="text";
        nameInput.id="recommendation-name";
        nameInput.placeholder="名前";

        nameInput.setAttribute("autocomplete","off");
        nameInput.setAttribute("name","recommendation-name");

        nameInput.value=recommendationName;

        nameInput.addEventListener("input",()=>{
            recommendationName=nameInput.value;
        });

        nameInput.addEventListener("blur",()=>{
            if(nameInput.value.trim()===""){
                nameInput.value="名無し";
                recommendationName="名無し";
            }
        });

        //名前入力欄と注意書きをまとめる
        const nameArea=document.createElement("span");
        nameArea.className="name-area";

        const nameNote=document.createElement("small");
        nameNote.className="name-note";
        nameNote.textContent="※入力がない場合は「名無し」と表記されます";

        nameArea.append(nameInput,nameNote);

        yearTitle.append(
            nameInput,
            document.createTextNode("の2026年おすすめアーカイブ")
        );

        selectedVideoList.appendChild(yearTitle);

        //選択した動画を表示
        yearVideos.forEach(video=>{
            const card=document.createElement("div");
            card.className="preview-video";

            card.innerHTML=`
                <img src="${video.thumbnail}" alt="${video.title}">
                <div class="preview-video-info">
                    <h4>${video.title}</h4>
                    <p>${video.publishedAt.slice(0,10)}</p>
                    <label>おすすめポイント</label>
                    <textarea
                        class="recommendation-comment"
                        data-video-id="${video.videoId}"
                        placeholder="この動画のおすすめポイントがあれば書いてください"
                    >${recommendationComments[video.videoId]||""}</textarea>
                </div>
            `;

            selectedVideoList.appendChild(card);

            const commentInput=card.querySelector(".recommendation-comment");

            commentInput.addEventListener("input",()=>{
                recommendationComments[video.videoId]=commentInput.value;
            });
        });
    });

    //作成画面を非表示にする
    document.getElementById("create-screen").classList.add("hidden");
    //プレビュー画面を表示
    previewScreen.classList.remove("hidden");
}

//選択画面に戻るボタン
document
    .getElementById("back-to-selection-button")
    .addEventListener("click",()=>{
        //プレビュー画面を非表示にする
        document
            .getElementById("preview-screen")
            .classList.add("hidden");
        //作成画面を表示する
        document
            .getElementById("create-screen")
            .classList.remove("hidden");
    })

//選択した動画を確認
document
    .getElementById("fixed-preview-button")
    .addEventListener("click", ()=>{
        showPreview();
    });

//完成画面
function showResult(){
    //現在のカテゴリの選択内容を保存
    saveCurrentSelection();
    
    const createScreen=document.getElementById("create-screen");
    const previewScreen=document.getElementById("preview-screen");
    const resultScreen=document.getElementById("result-screen");
    const result=document.getElementById("result");
    
    result.innerHTML="";

    //タイトル
    const title=document.createElement("h3");
    title.textContent="おすすめけんもち";

    result.appendChild(title);

    //SNS共有ボタン
    const shareButton=document.createElement("button");

    shareButton.id="share-button";
    shareButton.textContent="SNSで共有する";

    //ボタンを結果画面の先頭に追加
    result.appendChild(shareButton);

    //ボタンのイベント
    shareButton.addEventListener("click",()=>{
        shareRecommendation();
    });

    //カテゴリごとに表示する動画をまとめる
    const selectionEntries=Object.entries(yearSelections)
        .filter(([key,yearVideos])=>{
            return Array.isArray(yearVideos) && yearVideos.length>0;
        })
        .sort(([keyA],[keyB])=>{
            //全動画カテゴリは先頭に表示
            if(keyA==="all") return -1;
            if(keyB==="all") return 1;

            return Number(keyA)-Number(keyB);
        });
    selectionEntries.forEach(([key,yearVideos])=>{
        const yearSection=document.createElement("section");
        yearSection.className="result-video-list";

        //カテゴリの見出し
        const yearTitle=document.createElement("h4");
        yearTitle.textContent=`${recommendationName.trim() || "名無し"}の2026年おすすめアーカイブ`;

        yearSection.appendChild(yearTitle);

        //選択した動画を表示
        yearVideos.forEach(video=>{
            const item=document.createElement("div");

            item.className="result-video";

            const comment=recommendationComments[video.videoId]||"";

            item.innerHTML=`
                <img src="${video.thumbnail}" alt="${video.title}">
                <h4>${video.title}</h4>
                ${comment ? `<p>${comment}</p>`:""}
            `;

            //動画クリック時の処理
            item.addEventListener("click",()=>{
                playVideo(video.videoId);
            });
            
            yearSection.appendChild(item);
        });

        result.appendChild(yearSection);
    
    });

    createScreen.classList.add("hidden");
    previewScreen.classList.add("hidden");
    resultScreen.classList.remove("hidden");
}

//新しいおすすめを作成
function startNewRecommendation(){
    //選択内容とコメントをリセット
    yearSelections={};
    selectedVideos=[];
    selectedYear="2026";
    selectedCategory="year";
    recommendationComments={};
    recommendationName="";

    //プレビュー画面を隠す
    document
        .getElementById("preview-screen")
        .classList.add("hidden");

    //完成画面を隠す
    document
        .getElementById("result-screen")
        .classList.add("hidden");

    //共有画面を隠す
    document
        .getElementById("shared-screen")
        .classList.add("hidden");
        
    //ショート除外のチェックを解除
    document
        .getElementById("exclude-shorts")
        .checked=false;

    //選択数とボタンの状態を更新
    updateSelectionCount();

    //2026年の動画一覧を再表示
    showVideosByYear("2026");
    
    //作成画面を表示
    document
        .getElementById("create-screen")
        .classList.remove("hidden");

}

//動画を再生する
function playVideo(videoId){
    window.open(`https://www.youtube.com/watch?v=${videoId}`,"_blank");
}

//共有画面
function showSharedResult(sharedData){
    const sharedScreen=document.getElementById("shared-screen");
    const sharedResult=document.getElementById("shared-result");

    sharedResult.innerHTML="";

    //カテゴリごとに表示する動画をまとめる
    const selectionEntries=Object.entries(sharedData)
        .filter(([key,yearVideos])=>{
            return Array.isArray(yearVideos) && yearVideos.length>0;
        })
        .sort(([keyA],[keyB])=>{
            //全動画カテゴリは先頭に表示
            if(keyA==="all") return -1;
            if(keyB==="all") return 1;

            return Number(keyA)-Number(keyB);
        });
        
    selectionEntries.forEach(([key,yearVideos])=>{
        const yearSection=document.createElement("section");
        yearSection.className="result-video-list";

        //カテゴリの見出し
        const yearTitle=document.createElement("h3");

        const displayName=
            typeof sharedData.name === "string" && sharedData.name.trim()
                ? sharedData.name.trim()
                : "名無し";

        yearTitle.textContent=`${displayName}の2026年おすすめアーカイブ`;

        yearSection.appendChild(yearTitle);

        yearVideos.forEach(sharedVideo=>{
            const video=videos.find(
                item=>item.videoId===sharedVideo.videoId
            );

            //動画情報が見つからない場合は表示しない
            if(!video){
                return;
            }

            const item=document.createElement("div");
            item.className="result-video";

            const title=document.createElement("h4");
            title.textContent=video.title;

            const thumbnail=document.createElement("img");
            thumbnail.src=video.thumbnail;
            thumbnail.alt=video.title;

            item.appendChild(thumbnail);
            item.appendChild(title);

            //オススメコメントがある場合のみ表示
            if(sharedVideo.comment){
                const comment=document.createElement("p");
                comment.textContent=sharedVideo.comment;

                item.appendChild(comment);
            }

            item.addEventListener("click",()=>{
                playVideo(video.videoId);
            });

            yearSection.appendChild(item);

        });

        sharedResult.appendChild(yearSection);

    });

    //作成画面・プレビュー画面・完成画面を隠す
    document.getElementById("create-screen").classList.add("hidden");
    document.getElementById("preview-screen").classList.add("hidden");
    document.getElementById("result-screen").classList.add("hidden");

    //共有閲覧画面を表示
    sharedScreen.classList.remove("hidden");

}

//完成ボタン
document
    .getElementById("complete-button")
    .addEventListener("click",()=>{
        showResult();
    });

//戻るボタン
document
    .getElementById("back-button")
    .addEventListener("click",()=>{
        startNewRecommendation();
    });

//共有画面から自分も作成する
document
    .getElementById("make-your-own-button")
    .addEventListener("click",()=>{
        startNewRecommendation();
    });

//おすすめデータを保存し、共有URLを作成する
async function shareRecommendation(){
    //選択中の年の内容を保存
    if(selectedYear !== ""){
        yearSelections[selectedYear]=[...selectedVideos];
    }

    //共有用データを作成
    const sharedData={};

    Object.entries(yearSelections).forEach(([year,yearVideos])=>{
        if(yearVideos.length===0){
            return;
        }
        sharedData[year]=yearVideos.map(video=>({
            videoId: video.videoId,
            comment: recommendationComments[video.videoId] || ""
        }));
    });
    if(Object.keys(sharedData).length===0){
        alert("共有する動画がありません。");
        return;
    }

    sharedData.name=recommendationName.trim() || "名無し";

    const shareButton=document.getElementById("share-button");
    shareButton.disabled=true;

    try{
        //Workerへ保存リクエストを送信
        const response=await fetch(
            `${API_BASE_URL}/api/recommendations`,
            {
                method: "POST",
                headers: {"Content-Type":"application/json"},
                body: JSON.stringify(sharedData)
            }
        );

        if(!response.ok){
            throw new Error(`保存に失敗しました：${response.status}`);
        }

        const result=await response.json();

        if(!result.id){
            throw new Error("共有IDを取得できませんでした。");
        }

        //現在のページURLに共有IDを付ける
        const shareURL=new URL(window.location.href);
        shareURL.search="";
        shareURL.hash="";
        shareURL.searchParams.set("id",result.id);

        //共有URLを表示
        let shareArea=document.getElementById("share-url-area");

        if(!shareArea){
            shareArea=document.createElement("div");
            shareArea.id="share-url-area";
            shareButton.insertAdjacentElement("afterend",shareArea);
        }

        shareArea.replaceChildren();

        const message=document.createElement("p");
        message.textContent="共有URLを作成しました！";
        
        const urlInput=document.createElement("input");
        urlInput.type="text";
        urlInput.value=shareURL.href;
        urlInput.readOnly=true;
        urlInput.setAttribute("aria-label","共有URL");

        const copyButton=document.createElement("button");
        copyButton.type="button";
        copyButton.textContent="URLをコピー";

        copyButton.addEventListener("click",async()=>{
            try{
                await navigator.clipboard.writeText(shareURL.href);
                copyButton.textContent="コピーしました！";
            }catch(error){
                urlInput.focus();
                urlInput.select();
                copyButton.textContent="URLを選択してコピーしてください";
            }
        });

        const guide=document.createElement("p");
        guide.textContent="コピーしたURLを、SNS等で共有できます。";

        shareArea.append(message,urlInput,copyButton,guide);
    }catch(error){
        console.error("共有URLの作成に失敗しました",error);
        alert("共有URLを作成できませんでした。\n通信環境やWorkerの設定を確認してください。");
    }finally{
        shareButton.disabled=false;
    }
}

//共有URLからおすすめを読み込む
async function loadSharedRecommendation(){
    //URLから共有IDを取得
    const params=new URLSearchParams(window.location.search);
    const id=params.get("id");

    //共有IDがなければ何もしない
    if(!id){
        return;
    }

    //共有IDの形式を確認
    if(!/^[a-f0-9]{32}$/.test(id)){
        alert("共有URLが正しくありません。");
        return;
    }

    try{
        //Workerから共有データを取得
        const response=await fetch(
            `${API_BASE_URL}/api/recommendations/${id}`
        );

        if(!response.ok){
            throw new Error("共有データを取得できませんでした。");
        }

        const sharedData=await response.json();

        //取得したおすすめを表示
        showSharedResult(sharedData);
    }catch(error){
        console.error("共有データの読み込みに失敗しました。",error);
        alert("おすすめを読み込めませんでした。共有URLを確認してください。");
    }
}

//初期化
async function initializeApp(){
    await loadVideos();
    
    //2026年を選択状態にする
    selectedCategory="year";
    selectedYear="2026";

    //2026年の動画一覧を表示
    showVideosByYear("2026");

    //共有URLからの読み込み
    await loadSharedRecommendation();
}

initializeApp();