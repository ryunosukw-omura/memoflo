// ========================================
// MEMORY FLOW
// Wedding Photo Wall
//
// 左 → 右
// 最新200枚
// 新着演出
// リアルタイム追加・削除
//
// NEW
// 写真タップ
// 1枚保存
// 1枚シェア
// 最大10枚選択
// 複数写真まとめてシェア
// 複数写真まとめて保存
// ========================================


// ========================================
// 1. Supabase設定
// ========================================

const SUPABASE_URL =
    "https://tnqnowlvtnrzrcydcsmi.supabase.co";

const SUPABASE_ANON_KEY =
    "sb_publishable_Mp7PsY2wh5VZtEDYC9fHrg_wvFDa8rO";

const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    );


// ========================================
// 2. 基本設定
// ========================================

const photoWall =
    document.getElementById("photoWall");

const FLOW_DURATION = 31;

const MAX_DISPLAY_PHOTOS = 200;

const MAX_SELECTED_PHOTOS = 10;

const PHOTO_LANES = [
    34,
    46,
    58,
    70
];

let lastLaneIndex = -1;

let displayedPhotos = [];

let newPhotoQueue = [];

let isSpecialPhotoPlaying = false;

let currentSpecialPhotoId = null;


// ========================================
// 3. 選択・シェア用
// ========================================

let selectionMode = false;

let selectedPhotos = [];

let currentPreviewPhoto = null;


// ========================================
// 4. レーンを選ぶ
// ========================================

function getNextLane() {

    let laneIndex;

    do {

        laneIndex =
            Math.floor(
                Math.random() *
                PHOTO_LANES.length
            );

    } while (
        laneIndex === lastLaneIndex &&
        PHOTO_LANES.length > 1
    );

    lastLaneIndex = laneIndex;

    return PHOTO_LANES[laneIndex];
}


// ========================================
// 5. エラー表示
// ========================================

function showError(message) {

    console.error(message);

    let errorBox =
        document.getElementById(
            "photoError"
        );

    if (!errorBox) {

        errorBox =
            document.createElement("div");

        errorBox.id =
            "photoError";

        errorBox.style.position =
            "fixed";

        errorBox.style.left =
            "15px";

        errorBox.style.bottom =
            "15px";

        errorBox.style.padding =
            "10px 14px";

        errorBox.style.background =
            "rgba(0,0,0,0.75)";

        errorBox.style.color =
            "white";

        errorBox.style.fontSize =
            "13px";

        errorBox.style.zIndex =
            "99999";

        errorBox.style.borderRadius =
            "6px";

        document.body.appendChild(
            errorBox
        );
    }

    errorBox.textContent =
        message;

    setTimeout(
        function () {

            if (errorBox) {

                errorBox.remove();
            }

        },
        4000
    );
}


// ========================================
// 6. メッセージ表示
// ========================================

function showPhotoMessage(message) {

    let box =
        document.getElementById(
            "memoryFlowMessage"
        );

    if (!box) {

        box =
            document.createElement("div");

        box.id =
            "memoryFlowMessage";

        document.body.appendChild(box);
    }

    box.textContent =
        message;

    box.classList.add(
        "show"
    );

    clearTimeout(
        box.hideTimer
    );

    box.hideTimer =
        setTimeout(
            function () {

                box.classList.remove(
                    "show"
                );

            },
            2500
        );
}


// ========================================
// 7. 表示中写真として登録
// ========================================

function registerDisplayedPhoto(
    photoData
) {

    if (
        !photoData ||
        !photoData.id
    ) {

        return;
    }

    const alreadyExists =
        displayedPhotos.some(
            item =>
                item.id ===
                photoData.id
        );

    if (alreadyExists) {

        return;
    }

    displayedPhotos.push({

        id:
            photoData.id,

        image_url:
            photoData.image_url
    });

    trimDisplayedPhotos();
}


// ========================================
// 8. 200枚を超えた写真を外す
// ========================================

function trimDisplayedPhotos() {

    while (
        displayedPhotos.length >
        MAX_DISPLAY_PHOTOS
    ) {

        const oldest =
            displayedPhotos.shift();

        if (!oldest) {

            continue;
        }

        removePhotoElementsById(
            oldest.id
        );
    }
}


// ========================================
// 9. 写真DOM削除
// ========================================

function removePhotoElementsById(
    photoId
) {

    if (!photoId) {

        return;
    }

    const elements =
        document.querySelectorAll(
            '.photo[data-photo-id="' +
            CSS.escape(
                String(photoId)
            ) +
            '"]'
        );

    elements.forEach(
        element => {

            element.remove();
        }
    );
}


// ========================================
// 10. 写真データ取得
// ========================================

function getPhotoDataById(
    photoId
) {

    return (
        displayedPhotos.find(
            item =>
                String(item.id) ===
                String(photoId)
        ) ||
        newPhotoQueue.find(
            item =>
                String(item.id) ===
                String(photoId)
        ) ||
        null
    );
}


// ========================================
// 11. 写真タップ処理を追加
// ========================================

function attachPhotoInteraction(
    photo,
    photoData
) {

    if (
        !photo ||
        !photoData
    ) {

        return;
    }

    photo.style.cursor =
        "pointer";

    photo.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();

            if (selectionMode) {

                togglePhotoSelection(
                    photoData
                );

                return;
            }

            openPhotoPreview(
                photoData
            );
        }
    );
}


// ========================================
// 12. 通常写真を作成
// ========================================

function createNormalPhoto(
    photoData,
    startDelay = 0
) {

    if (
        !photoData ||
        !photoData.image_url
    ) {

        return;
    }

    const photo =
        document.createElement("img");

    photo.classList.add(
        "photo"
    );

    if (photoData.id) {

        photo.dataset.photoId =
            photoData.id;
    }

    const width =
        Math.random() * 80 + 140;

    const height =
        width * 0.72;

    photo.style.width =
        width + "px";

    photo.style.height =
        height + "px";

    photo.style.top =
        getNextLane() + "%";

    photo.style.left =
        "-300px";

    const rotation =
        Math.random() * 16 - 8;

    photo.style.setProperty(
        "--rotation",
        rotation + "deg"
    );

    const duration =
        FLOW_DURATION +
        Math.random() * 4 -
        2;

    photo.style.setProperty(
        "--flow-duration",
        duration + "s"
    );

    photo.style.animationDelay =
        "-" +
        startDelay +
        "s";

    attachPhotoInteraction(
        photo,
        photoData
    );

    let started = false;

    function startOnce() {

        if (started) {

            return;
        }

        started = true;

        startFlow(photo);
    }

    photo.addEventListener(
        "load",
        startOnce,
        {
            once: true
        }
    );

    photo.addEventListener(
        "error",
        function () {

            console.error(
                "画像読み込み失敗:",
                photoData.image_url
            );

            photo.remove();
        },
        {
            once: true
        }
    );

    photoWall.appendChild(
        photo
    );

    photo.src =
        photoData.image_url;

    if (
        photo.complete &&
        photo.naturalWidth > 0
    ) {

        startOnce();
    }
}


// ========================================
// 13. 写真を流す
// ========================================

function startFlow(photo) {

    if (
        !photo ||
        !photo.isConnected
    ) {

        return;
    }

    photo.classList.remove(
        "photo-flow"
    );

    void photo.offsetWidth;

    photo.classList.add(
        "photo-flow"
    );
}


// ========================================
// 14. 通常写真の周回
// ========================================

photoWall.addEventListener(
    "animationend",
    function (event) {

        const photo =
            event.target;

        if (
            !photo.classList ||
            !photo.classList.contains(
                "photo-flow"
            )
        ) {

            return;
        }

        if (
            !photo.isConnected
        ) {

            return;
        }

        photo.classList.remove(
            "photo-flow"
        );

        photo.style.animationDelay =
            "0s";

        photo.style.left =
            "-300px";

        photo.style.top =
            getNextLane() + "%";

        const rotation =
            Math.random() * 16 - 8;

        photo.style.setProperty(
            "--rotation",
            rotation + "deg"
        );

        const duration =
            FLOW_DURATION +
            Math.random() * 4 -
            2;

        photo.style.setProperty(
            "--flow-duration",
            duration + "s"
        );

        requestAnimationFrame(
            function () {

                requestAnimationFrame(
                    function () {

                        startFlow(photo);
                    }
                );
            }
        );
    }
);


// ========================================
// 15. 新着写真を中央表示
// ========================================

function createSpecialPhoto(
    photoData
) {

    if (
        !photoData ||
        !photoData.image_url
    ) {

        isSpecialPhotoPlaying =
            false;

        currentSpecialPhotoId =
            null;

        playNextQueuedPhoto();

        return;
    }

    const photo =
        document.createElement("img");

    photo.classList.add(
        "photo",
        "new-photo"
    );

    if (photoData.id) {

        photo.dataset.photoId =
            photoData.id;
    }

    currentSpecialPhotoId =
        photoData.id || null;

    const maxWidth =
        Math.min(
            window.innerWidth * 0.46,
            460
        );

    const maxHeight =
        Math.min(
            window.innerHeight * 0.55,
            560
        );

    photo.style.maxWidth =
        maxWidth + "px";

    photo.style.maxHeight =
        maxHeight + "px";

    photo.style.left =
        "50%";

    photo.style.top =
        "58%";

    attachPhotoInteraction(
        photo,
        photoData
    );

    let handled = false;

    function finishNewPhoto() {

        if (handled) {

            return;
        }

        handled = true;

        createSparkles();

        setTimeout(
            function () {

                if (
                    !photo.isConnected
                ) {

                    return;
                }

                changeSpecialToNormal(
                    photo,
                    photoData
                );

            },
            3800
        );
    }

    photo.addEventListener(
        "load",
        finishNewPhoto,
        {
            once: true
        }
    );

    photo.addEventListener(
        "error",
        function () {

            console.error(
                "新着写真読み込み失敗:",
                photoData.image_url
            );

            photo.remove();

            isSpecialPhotoPlaying =
                false;

            currentSpecialPhotoId =
                null;

            playNextQueuedPhoto();
        },
        {
            once: true
        }
    );

    photoWall.appendChild(
        photo
    );

    photo.src =
        photoData.image_url;

    if (
        photo.complete &&
        photo.naturalWidth > 0
    ) {

        finishNewPhoto();
    }
}


// ========================================
// 16. 新着写真 → 通常写真
// ========================================

function changeSpecialToNormal(
    photo,
    photoData
) {

    if (
        !photo ||
        !photo.isConnected
    ) {

        isSpecialPhotoPlaying =
            false;

        currentSpecialPhotoId =
            null;

        playNextQueuedPhoto();

        return;
    }

    photo.classList.remove(
        "new-photo"
    );

    photo.classList.remove(
        "photo-flow"
    );

    const width =
        Math.random() * 80 + 140;

    const height =
        width * 0.72;

    photo.style.width =
        width + "px";

    photo.style.height =
        height + "px";

    photo.style.maxWidth =
        "";

    photo.style.maxHeight =
        "";

    photo.style.top =
        getNextLane() + "%";

    photo.style.left =
        "-300px";

    const rotation =
        Math.random() * 16 - 8;

    photo.style.setProperty(
        "--rotation",
        rotation + "deg"
    );

    const duration =
        FLOW_DURATION +
        Math.random() * 4 -
        2;

    photo.style.setProperty(
        "--flow-duration",
        duration + "s"
    );

    photo.style.animation =
        "";

    photo.style.animationDelay =
        "0s";

    registerDisplayedPhoto(
        photoData
    );

    isSpecialPhotoPlaying =
        false;

    currentSpecialPhotoId =
        null;

    requestAnimationFrame(
        function () {

            startFlow(photo);
        }
    );

    playNextQueuedPhoto();
}


// ========================================
// 17. 投稿時の上品なキラキラ
//
// シルバー 55%
// 白       35%
// 淡い金   10%
// ========================================

function createSparkles() {

    const sparkleCount =
        22;

    for (
        let i = 0;
        i < sparkleCount;
        i++
    ) {

        const sparkle =
            document.createElement(
                "div"
            );

        sparkle.classList.add(
            "photo-sparkle"
        );

        const colorRandom =
            Math.random();

        if (
            colorRandom < 0.55
        ) {

            sparkle.style.color =
                "#e3e8ee";

        } else if (
            colorRandom < 0.90
        ) {

            sparkle.style.color =
                "#ffffff";

        } else {

            sparkle.style.color =
                "#ead59a";
        }

        const angle =
            Math.random() *
            Math.PI *
            2;

        const startRadiusX =
            13 +
            Math.random() *
            13;

        const startRadiusY =
            11 +
            Math.random() *
            13;

        const startX =
            50 +
            Math.cos(angle) *
            startRadiusX;

        const startY =
            58 +
            Math.sin(angle) *
            startRadiusY;

        sparkle.style.left =
            startX + "%";

        sparkle.style.top =
            startY + "%";

        const distance =
            55 +
            Math.random() *
            100;

        sparkle.style.setProperty(
            "--sparkle-x",
            Math.cos(angle) *
            distance +
            "px"
        );

        sparkle.style.setProperty(
            "--sparkle-y",
            Math.sin(angle) *
            distance +
            "px"
        );

        const size =
            3.5 +
            Math.random() *
            5.5;

        sparkle.style.width =
            size + "px";

        sparkle.style.height =
            size + "px";

        sparkle.style.background =
            "transparent";

        sparkle.style.boxShadow =
            "none";

        const delay =
            Math.random() *
            520;

        sparkle.style.animationDelay =
            delay + "ms";

        sparkle.style.zIndex =
            "9998";

        photoWall.appendChild(
            sparkle
        );

        setTimeout(
            function () {

                if (
                    sparkle.isConnected
                ) {

                    sparkle.remove();
                }

            },
            1800 + delay
        );
    }
}


// ========================================
// 18. 新着写真を待機列へ
// ========================================

function enqueueNewPhoto(
    photoData
) {

    if (
        !photoData ||
        !photoData.id ||
        !photoData.image_url
    ) {

        return;
    }

    const alreadyDisplayed =
        displayedPhotos.some(
            item =>
                item.id ===
                photoData.id
        );

    if (alreadyDisplayed) {

        return;
    }

    const alreadyQueued =
        newPhotoQueue.some(
            item =>
                item.id ===
                photoData.id
        );

    if (alreadyQueued) {

        return;
    }

    if (
        currentSpecialPhotoId ===
        photoData.id
    ) {

        return;
    }

    newPhotoQueue.push(
        photoData
    );

    playNextQueuedPhoto();
}


// ========================================
// 19. 待機列の次の写真
// ========================================

function playNextQueuedPhoto() {

    if (
        isSpecialPhotoPlaying
    ) {

        return;
    }

    if (
        newPhotoQueue.length === 0
    ) {

        return;
    }

    const nextPhoto =
        newPhotoQueue.shift();

    if (!nextPhoto) {

        return;
    }

    isSpecialPhotoPlaying =
        true;

    createSpecialPhoto(
        nextPhoto
    );
}
// ========================================
// 20. 写真プレビューUIを作成
// ========================================

function createPhotoViewerUI() {

    if (
        document.getElementById(
            "memoryFlowViewer"
        )
    ) {

        return;
    }

    const viewer =
        document.createElement("div");

    viewer.id =
        "memoryFlowViewer";

    viewer.innerHTML = `
        <div class="mf-viewer-backdrop"></div>

        <div class="mf-viewer-content">

            <button
                type="button"
                class="mf-close-button"
                id="mfCloseViewer"
                aria-label="閉じる"
            >
                ×
            </button>

            <div class="mf-viewer-image-area">

                <img
                    id="mfViewerImage"
                    class="mf-viewer-image"
                    alt="選択した写真"
                >

            </div>

            <div class="mf-viewer-actions">

                <button
                    type="button"
                    class="mf-action-button"
                    id="mfSaveOne"
                >
                    ↓ 写真を保存
                </button>

                <button
                    type="button"
                    class="mf-action-button mf-primary-button"
                    id="mfShareOne"
                >
                    ↗ シェア
                </button>

                <button
                    type="button"
                    class="mf-action-button"
                    id="mfStartSelection"
                >
                    ✓ 複数選択
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(
        viewer
    );


    document
        .getElementById(
            "mfCloseViewer"
        )
        .addEventListener(
            "click",
            closePhotoPreview
        );


    viewer
        .querySelector(
            ".mf-viewer-backdrop"
        )
        .addEventListener(
            "click",
            closePhotoPreview
        );


    document
        .getElementById(
            "mfSaveOne"
        )
        .addEventListener(
            "click",
            async function () {

                if (
                    !currentPreviewPhoto
                ) {

                    return;
                }

                await saveSinglePhoto(
                    currentPreviewPhoto
                );
            }
        );


    document
        .getElementById(
            "mfShareOne"
        )
        .addEventListener(
            "click",
            async function () {

                if (
                    !currentPreviewPhoto
                ) {

                    return;
                }

                await sharePhotos(
                    [
                        currentPreviewPhoto
                    ]
                );
            }
        );


    document
        .getElementById(
            "mfStartSelection"
        )
        .addEventListener(
            "click",
            function () {

                const firstPhoto =
                    currentPreviewPhoto;

                closePhotoPreview();

                startSelectionMode();

                if (
                    firstPhoto
                ) {

                    togglePhotoSelection(
                        firstPhoto
                    );
                }
            }
        );
}


// ========================================
// 21. 写真を拡大表示
// ========================================

function openPhotoPreview(
    photoData
) {

    if (
        !photoData ||
        !photoData.image_url
    ) {

        return;
    }

    createPhotoViewerUI();

    currentPreviewPhoto =
        photoData;

    const viewer =
        document.getElementById(
            "memoryFlowViewer"
        );

    const image =
        document.getElementById(
            "mfViewerImage"
        );

    image.src =
        photoData.image_url;

    viewer.classList.add(
        "open"
    );

    document.body.classList.add(
        "mf-modal-open"
    );
}


// ========================================
// 22. 拡大表示を閉じる
// ========================================

function closePhotoPreview() {

    const viewer =
        document.getElementById(
            "memoryFlowViewer"
        );

    if (viewer) {

        viewer.classList.remove(
            "open"
        );
    }

    currentPreviewPhoto =
        null;

    document.body.classList.remove(
        "mf-modal-open"
    );
}


// ========================================
// 23. URLから画像ファイルを作る
// ========================================

async function photoToFile(
    photoData,
    index = 0
) {

    if (
        !photoData ||
        !photoData.image_url
    ) {

        throw new Error(
            "画像URLがありません"
        );
    }

    const response =
        await fetch(
            photoData.image_url,
            {
                mode: "cors",
                cache: "no-store"
            }
        );

    if (
        !response.ok
    ) {

        throw new Error(
            "画像を取得できませんでした"
        );
    }

    const blob =
        await response.blob();

    let extension =
        "jpg";

    if (
        blob.type === "image/png"
    ) {

        extension =
            "png";

    } else if (
        blob.type === "image/webp"
    ) {

        extension =
            "webp";

    } else if (
        blob.type === "image/heic" ||
        blob.type === "image/heif"
    ) {

        extension =
            "heic";
    }

    const number =
        String(
            index + 1
        ).padStart(
            2,
            "0"
        );

    return new File(
        [
            blob
        ],
        `MEMORY-FLOW-${number}.${extension}`,
        {
            type:
                blob.type ||
                "image/jpeg"
        }
    );
}


// ========================================
// 24. 1枚保存
// ========================================

async function saveSinglePhoto(
    photoData
) {

    try {

        showPhotoMessage(
            "写真を準備しています…"
        );

        const file =
            await photoToFile(
                photoData,
                0
            );

        // --------------------------------
        // スマホでは共有メニューを優先
        // 「画像を保存」が使える端末向け
        // --------------------------------

        if (
            navigator.share &&
            navigator.canShare &&
            navigator.canShare({
                files: [file]
            })
        ) {

            try {

                await navigator.share({
                    files: [file]
                });

                return;

            } catch (error) {

                if (
                    error &&
                    error.name ===
                    "AbortError"
                ) {

                    return;
                }

                console.log(
                    "共有保存を使用できません:",
                    error
                );
            }
        }


        // --------------------------------
        // PC・対応ブラウザは直接DL
        // --------------------------------

        downloadFile(
            file
        );

        showPhotoMessage(
            "写真を保存しました"
        );

    } catch (error) {

        console.error(
            error
        );

        showError(
            "写真を保存できませんでした"
        );
    }
}


// ========================================
// 25. ファイルを直接ダウンロード
// ========================================

function downloadFile(
    file
) {

    const objectUrl =
        URL.createObjectURL(
            file
        );

    const link =
        document.createElement(
            "a"
        );

    link.href =
        objectUrl;

    link.download =
        file.name;

    link.style.display =
        "none";

    document.body.appendChild(
        link
    );

    link.click();

    link.remove();

    setTimeout(
        function () {

            URL.revokeObjectURL(
                objectUrl
            );

        },
        3000
    );
}


// ========================================
// 26. 写真をシェア
// ========================================

async function sharePhotos(
    photos
) {

    if (
        !photos ||
        photos.length === 0
    ) {

        showPhotoMessage(
            "写真を選択してください"
        );

        return;
    }

    try {

        showPhotoMessage(
            photos.length === 1
                ? "写真を準備しています…"
                : `${photos.length}枚を準備しています…`
        );

        const files = [];

        for (
            let i = 0;
            i < photos.length;
            i++
        ) {

            const file =
                await photoToFile(
                    photos[i],
                    i
                );

            files.push(
                file
            );
        }


        // --------------------------------
        // Web Share API
        // LINE / メッセージ / AirDrop等
        // --------------------------------

        if (
            navigator.share &&
            navigator.canShare &&
            navigator.canShare({
                files: files
            })
        ) {

            try {

                await navigator.share({
                    files: files
                });

                return;

            } catch (error) {

                if (
                    error &&
                    error.name ===
                    "AbortError"
                ) {

                    return;
                }

                console.error(
                    "共有エラー:",
                    error
                );
            }
        }


        // --------------------------------
        // 複数共有非対応ならDLへ
        // --------------------------------

        if (
            files.length === 1
        ) {

            downloadFile(
                files[0]
            );

            showPhotoMessage(
                "共有に対応していないため写真を保存しました"
            );

            return;
        }


        files.forEach(
            function (
                file,
                index
            ) {

                setTimeout(
                    function () {

                        downloadFile(
                            file
                        );

                    },
                    index * 350
                );
            }
        );

        showPhotoMessage(
            "この端末では一括共有できないため写真を保存します"
        );

    } catch (error) {

        console.error(
            "写真共有エラー:",
            error
        );

        showError(
            "写真を共有できませんでした"
        );
    }
}


// ========================================
// 27. 複数選択UI
// ========================================

function createSelectionUI() {

    if (
        document.getElementById(
            "mfSelectionBar"
        )
    ) {

        return;
    }

    const bar =
        document.createElement(
            "div"
        );

    bar.id =
        "mfSelectionBar";

    bar.innerHTML = `
        <div class="mf-selection-inner">

            <div class="mf-selection-info">

                <strong id="mfSelectionCount">
                    0
                </strong>

                <span>
                    / 10枚 選択中
                </span>

            </div>

            <div class="mf-selection-actions">

                <button
                    type="button"
                    id="mfShareSelected"
                    class="mf-selection-button mf-share-selected"
                >
                    ↗ まとめてシェア
                </button>

                <button
                    type="button"
                    id="mfSaveSelected"
                    class="mf-selection-button"
                >
                    ↓ まとめて保存
                </button>

                <button
                    type="button"
                    id="mfCancelSelection"
                    class="mf-selection-button mf-cancel-selection"
                >
                    キャンセル
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(
        bar
    );


    document
        .getElementById(
            "mfShareSelected"
        )
        .addEventListener(
            "click",
            async function () {

                await sharePhotos(
                    selectedPhotos
                );
            }
        );


    document
        .getElementById(
            "mfSaveSelected"
        )
        .addEventListener(
            "click",
            async function () {

                await saveSelectedPhotos();
            }
        );


    document
        .getElementById(
            "mfCancelSelection"
        )
        .addEventListener(
            "click",
            stopSelectionMode
        );
}


// ========================================
// 28. 選択モード開始
// ========================================

function startSelectionMode() {

    selectionMode =
        true;

    selectedPhotos =
        [];

    createSelectionUI();

    const bar =
        document.getElementById(
            "mfSelectionBar"
        );

    if (bar) {

        bar.classList.add(
            "open"
        );
    }

    document.body.classList.add(
        "mf-selection-mode"
    );

    updateSelectionUI();

    showPhotoMessage(
        "写真を最大10枚まで選べます"
    );
}


// ========================================
// 29. 選択モード終了
// ========================================

function stopSelectionMode() {

    selectionMode =
        false;

    selectedPhotos =
        [];

    document.body.classList.remove(
        "mf-selection-mode"
    );

    document
        .querySelectorAll(
            ".photo.mf-selected"
        )
        .forEach(
            function (photo) {

                photo.classList.remove(
                    "mf-selected"
                );
            }
        );

    const bar =
        document.getElementById(
            "mfSelectionBar"
        );

    if (bar) {

        bar.classList.remove(
            "open"
        );
    }

    updateSelectionUI();
}


// ========================================
// 30. 写真を選択・解除
// ========================================

function togglePhotoSelection(
    photoData
) {

    if (
        !photoData ||
        !photoData.id
    ) {

        return;
    }

    const existingIndex =
        selectedPhotos.findIndex(
            item =>
                String(item.id) ===
                String(photoData.id)
        );


    // --------------------------------
    // 選択解除
    // --------------------------------

    if (
        existingIndex !== -1
    ) {

        selectedPhotos.splice(
            existingIndex,
            1
        );

        setPhotoSelectedVisual(
            photoData.id,
            false
        );

        updateSelectionUI();

        return;
    }


    // --------------------------------
    // 最大10枚
    // --------------------------------

    if (
        selectedPhotos.length >=
        MAX_SELECTED_PHOTOS
    ) {

        showPhotoMessage(
            "選択できる写真は最大10枚です"
        );

        return;
    }


    // --------------------------------
    // 選択追加
    // --------------------------------

    selectedPhotos.push(
        photoData
    );

    setPhotoSelectedVisual(
        photoData.id,
        true
    );

    updateSelectionUI();
}


// ========================================
// 31. 選択中の見た目
// ========================================

function setPhotoSelectedVisual(
    photoId,
    selected
) {

    const elements =
        document.querySelectorAll(
            '.photo[data-photo-id="' +
            CSS.escape(
                String(photoId)
            ) +
            '"]'
        );

    elements.forEach(
        function (element) {

            if (selected) {

                element.classList.add(
                    "mf-selected"
                );

            } else {

                element.classList.remove(
                    "mf-selected"
                );
            }
        }
    );
}


// ========================================
// 32. 選択枚数表示
// ========================================

function updateSelectionUI() {

    const count =
        document.getElementById(
            "mfSelectionCount"
        );

    if (count) {

        count.textContent =
            selectedPhotos.length;
    }


    const shareButton =
        document.getElementById(
            "mfShareSelected"
        );

    const saveButton =
        document.getElementById(
            "mfSaveSelected"
        );

    const disabled =
        selectedPhotos.length === 0;

    if (shareButton) {

        shareButton.disabled =
            disabled;
    }

    if (saveButton) {

        saveButton.disabled =
            disabled;
    }
}


// ========================================
// 33. 選択写真をまとめて保存
// ========================================

async function saveSelectedPhotos() {

    if (
        selectedPhotos.length === 0
    ) {

        showPhotoMessage(
            "写真を選択してください"
        );

        return;
    }

    try {

        showPhotoMessage(
            `${selectedPhotos.length}枚を準備しています…`
        );

        const files = [];

        for (
            let i = 0;
            i < selectedPhotos.length;
            i++
        ) {

            files.push(
                await photoToFile(
                    selectedPhotos[i],
                    i
                )
            );
        }


        // --------------------------------
        // スマホは共有シートを優先
        // --------------------------------

        if (
            navigator.share &&
            navigator.canShare &&
            navigator.canShare({
                files: files
            })
        ) {

            try {

                await navigator.share({
                    files: files
                });

                return;

            } catch (error) {

                if (
                    error &&
                    error.name ===
                    "AbortError"
                ) {

                    return;
                }
            }
        }


        // --------------------------------
        // 非対応端末は個別DL
        // --------------------------------

        files.forEach(
            function (
                file,
                index
            ) {

                setTimeout(
                    function () {

                        downloadFile(
                            file
                        );

                    },
                    index * 350
                );
            }
        );

        showPhotoMessage(
            `${files.length}枚を保存します`
        );

    } catch (error) {

        console.error(
            error
        );

        showError(
            "写真を保存できませんでした"
        );
    }
}


// ========================================
// 34. 初期写真取得
// ========================================

async function loadInitialPhotos() {

    const {
        data,
        error
    } =
        await supabaseClient
            .from(
                "photos"
            )
            .select(
                "id, image_url, created_at"
            )
            .order(
                "created_at",
                {
                    ascending:
                        false
                }
            )
            .limit(
                MAX_DISPLAY_PHOTOS
            );


    if (error) {

        showError(
            "写真取得エラー: " +
            error.message
        );

        return;
    }


    if (
        !data ||
        data.length === 0
    ) {

        console.log(
            "写真はまだありません"
        );

        return;
    }


    // 古い → 新しい順

    const photos =
        [...data].reverse();


    displayedPhotos =
        photos.map(
            photo => ({

                id:
                    photo.id,

                image_url:
                    photo.image_url
            })
        );


    const spacing =
        FLOW_DURATION /
        Math.max(
            photos.length,
            1
        );


    photos.forEach(
        function (
            photo,
            index
        ) {

            const startDelay =
                index *
                spacing;

            createNormalPhoto(
                photo,
                startDelay
            );
        }
    );


    console.log(
        "初期写真読み込み完了:",
        photos.length
    );
}


// ========================================
// 35. 新着写真リアルタイム監視
// ========================================

function subscribeToNewPhotos() {

    supabaseClient
        .channel(
            "photo-wall-insert-live"
        )

        .on(
            "postgres_changes",

            {
                event:
                    "INSERT",

                schema:
                    "public",

                table:
                    "photos"
            },

            function (
                payload
            ) {

                const newPhoto =
                    payload.new;

                console.log(
                    "新着写真:",
                    newPhoto
                );

                if (
                    !newPhoto ||
                    !newPhoto.image_url
                ) {

                    return;
                }

                enqueueNewPhoto(
                    newPhoto
                );
            }
        )

        .subscribe(
            function (
                status
            ) {

                console.log(
                    "Photo INSERT Realtime:",
                    status
                );
            }
        );
}


// ========================================
// 36. 削除写真リアルタイム監視
// ========================================

function subscribeToDeletedPhotos() {

    supabaseClient
        .channel(
            "photo-wall-delete-live"
        )

        .on(
            "postgres_changes",

            {
                event:
                    "DELETE",

                schema:
                    "public",

                table:
                    "photos"
            },

            function (
                payload
            ) {

                const deletedPhoto =
                    payload.old;

                if (
                    !deletedPhoto ||
                    !deletedPhoto.id
                ) {

                    return;
                }

                const deletedId =
                    deletedPhoto.id;


                displayedPhotos =
                    displayedPhotos.filter(
                        item =>
                            String(item.id) !==
                            String(deletedId)
                    );


                newPhotoQueue =
                    newPhotoQueue.filter(
                        item =>
                            String(item.id) !==
                            String(deletedId)
                    );


                selectedPhotos =
                    selectedPhotos.filter(
                        item =>
                            String(item.id) !==
                            String(deletedId)
                    );


                removePhotoElementsById(
                    deletedId
                );


                updateSelectionUI();


                if (
                    currentSpecialPhotoId ===
                    deletedId
                ) {

                    currentSpecialPhotoId =
                        null;

                    isSpecialPhotoPlaying =
                        false;

                    playNextQueuedPhoto();
                }


                if (
                    currentPreviewPhoto &&
                    String(
                        currentPreviewPhoto.id
                    ) ===
                    String(
                        deletedId
                    )
                ) {

                    closePhotoPreview();
                }
            }
        )

        .subscribe(
            function (
                status
            ) {

                console.log(
                    "Photo DELETE Realtime:",
                    status
                );
            }
        );
}


// ========================================
// 37. ESCキー
// ========================================

document.addEventListener(
    "keydown",
    function (event) {

        if (
            event.key !==
            "Escape"
        ) {

            return;
        }

        const viewer =
            document.getElementById(
                "memoryFlowViewer"
            );

        if (
            viewer &&
            viewer.classList.contains(
                "open"
            )
        ) {

            closePhotoPreview();

            return;
        }

        if (
            selectionMode
        ) {

            stopSelectionMode();
        }
    }
);


// ========================================
// 38. ページ表示状態
// ========================================

document.addEventListener(
    "visibilitychange",
    function () {

        if (
            document.hidden
        ) {

            console.log(
                "Photo wall hidden"
            );

        } else {

            console.log(
                "Photo wall visible"
            );
        }
    }
);


// ========================================
// 39. 初期化
// ========================================

async function initializePhotoWall() {

    if (
        !photoWall
    ) {

        console.error(
            "photoWall が見つかりません"
        );

        return;
    }

    console.log(
        "MEMORY FLOW START"
    );

    createPhotoViewerUI();

    createSelectionUI();

    await loadInitialPhotos();

    subscribeToNewPhotos();

    subscribeToDeletedPhotos();

    console.log(
        "MEMORY FLOW READY"
    );
}


// ========================================
// 40. 起動
// ========================================

initializePhotoWall();