const db_request = indexedDB.open("filesystem", 1);
db_request.onupgradeneeded = (event) => {
    const db = event.target.result;
    if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files");
    }
};
const db = await requestToPromise(db_request);
const animationLength = 1000;
export var manifest = await getManifest();
cacheManifest();
export var filePath = window.location.pathname.substring(1);

if (isValid(filePath) && isFile(filePath)){
    filePath = filePath.split('/').slice(0, -1).join('/');
}

window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

export function display404(){
    const displayTypes = ["man", "nano", "cat", "tilde"];
    const displayType = displayTypes[Math.trunc(displayTypes.length * Math.random())];
    window.location = "/.misc/404.txt?display_type=" + displayType;
}
function requestToPromise(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export function getParams(url){
    var params = {};
    var paramString = url.split("?").pop();
    var paramSplit = paramString.split('&');
    for (let i = 0; i < paramSplit.length; i++){
        var spl = paramSplit[i].split('=');
        params[spl[0]] = spl[1];
    }
    return params;
}

export function onMobile(){
    let check = false;
    (function(a){if(/(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i.test(a)||/1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0,4))) check = true;})(navigator.userAgent||navigator.vendor||window.opera);
    return check;
}

async function addManifestToDatabase(path, json){
    if (!json["is_dir"]){
        const response = await fetch("/static/home" + path);
        if (json["type"] == "text"){
            await cacheFileContent(path, await response.text());
        } else {
            await cacheFileContent(path, new Blob([await response.bytes()], {type: json["full_type"]}));
        }
        return;
    }
    for (const [key, value] of Object.entries(json["content"])){
        await addManifestToDatabase(path + "/" + key, value);
    }
}

async function mergeManifests(path, oldManifest, newManifest){
    for (const [key, value] of Object.entries(newManifest["content"])){
        if (!value["is_dir"]){
            oldManifest["content"][key] = structuredClone(value);
            await removeFileContent(path + "/" + key);
        } else {
            if (!Object.hasOwn(oldManifest["content"], key) || !oldManifest["content"][key]["is_dir"]){
                oldManifest["content"][key] = structuredClone(value);
            }
            await mergeManifests("/" + path + "/" + key, oldManifest["content"][key], value);
        }
    }
}

export async function getManifest(){
    var text = localStorage.getItem("manifest");
    var json;
    if (text == null){
        const response = await fetch("/static/manifest.json");
        if (!response.ok) {
            throw new Error('Failed to load ${path}');
        }
        text = await response.text();
        json = JSON.parse(text);
        await clearDatabase();
    } else {
        const latestVersion = await (await fetch("/api/version")).json();
        json = JSON.parse(text);
        const currentVersion = json["version"];
        if (latestVersion != currentVersion){
            const response = await fetch("/static/manifest.json");
            if (!response.ok) {
                throw new Error('Failed to load ${path}');
            }
            text = await response.text();
            const newJson = JSON.parse(text);
            await mergeManifests("", json, newJson);
            json["version"] = newJson["version"];
        }
    }
    return json;
}

export function clearDatabase(){
    try {
        const tx = db.transaction("files", "readwrite");
        const store = tx.objectStore("files");
        return requestToPromise(store.clear());
    } catch (error){
        return new Promise(() => {return 1;});
    }
}

export async function getFileContent(path){
    path = getAbsolutePath("/" + path);
    const tx = db.transaction("files", "readonly");
    const store = tx.objectStore("files");
    const file = get(path);
    if ((await requestToPromise(store.count(path))) <= 0){
        const response = await fetch("/static/home/" + path);
        var content;
        if (file["type"] == "text"){
            content = await response.text();
        } else {
            content = new Blob([await response.bytes()], {type: file["full_type"]});
        }
        await cacheFileContent(path, content);
        return content;
    } else {
        return await requestToPromise(store.get(path));
    }
}

export function cacheFileContent(path, content){
    path = getAbsolutePath("/" + path);
    const tx = db.transaction("files", "readwrite");
    const store = tx.objectStore("files");
    return requestToPromise(store.put(content, path));
}

export function removeFileContent(path){
    path = getAbsolutePath("/" + path);
    const tx = db.transaction("files", "readwrite");
    const store = tx.objectStore("files");
    return requestToPromise(store.delete(path));
}

export function cacheManifest(){
    localStorage.setItem("manifest", JSON.stringify(manifest));
}

export async function addImage(parentElement, src, height, caption){
    var absoluteSrc = getAbsolutePath(src);
    const imageContents = await getFileContent(absoluteSrc);
    const imageURL = URL.createObjectURL(imageContents);
    var html = "<span class=\"image_wrapper\">\n<img class=\"ghost\" src=\"" + imageURL + "\" height=" + height + "px>\n<div id=\"" + src + "\" class=\"img_container\">\n<img src=\"" + imageURL + "\" height=" + height + "px>\n</div>\n<span class=\"image_caption\">" + caption + "</span></span>";
    parentElement.insertAdjacentHTML("beforeend", html);
    var imageElement = document.getElementById(src);
    var styleSheet = window.document.styleSheets[0];
    var imageName = src.split("/").pop().split(".")[0];
    styleSheet.insertRule("@keyframes image-load-" + imageName +" {\nfrom { height: 0px; }\nto { height: " + height + "px; }\n}");
    imageElement.style.overflow = "hidden";
    imageElement.style.animation = "image-load-" + imageName + " 2s steps(50, end) forwards";
    imageElement.style.visibility = "visible";
    return html;
}

export function addListHeader(parentElement, name, id, color, num){
    var html = "<span class=\"list-header\" id=\"" + id + "_" + num + "\" data-text=\"\">" + name + "<span>";
    var mobile = onMobile();
    parentElement.insertAdjacentHTML("beforeend", html);
    var element = document.getElementById(id + "_" + num);
    element.addEventListener(mobile? "click":"mouseover", function(event) {
        var optionIds = element.dataset.text.split(',');
        var optionElement;
        for (var optionId of optionIds){
            if (optionId != ""){
                optionElement = document.getElementById(optionId);
                optionElement.style.visibility = mobile? (optionElement.style.visibility == 'visible'? 'hidden':'visible'):'visible';
            }
        }
    });
    if (!mobile){
        element.addEventListener("mouseout", function(event) {
            var optionIds = element.dataset.text.split(',');
            for (var optionId of optionIds){
                if (optionId != "" && document.getElementById(optionId).matches(":hover")){
                    return;
                }
            }
            for (var optionId of optionIds){
                if (optionId != ""){
                    document.getElementById(optionId).style.visibility='hidden';
                }
            }
        });
    }
    return "<span class=\"list-header\" id=\"ghost_" + id + "_" + num + "\" data-text=\"\">" + name + "<span>";
}

export function addListHeaderWithButton(parentElement, name, id, path, color, num, addButton){
    var html = "<span class=\"list-header\" id=\"" + id + "_" + num + "\" data-text=\"\" style=\"border: 0px;\"><span>";
    parentElement.insertAdjacentHTML("beforeend", html);
    var element = document.getElementById(id + "_" + num);
    var ghostHtml = addButton(element, name, path, color, num);
    element.addEventListener("mouseover", function(event) {
        var optionIds = element.dataset.text.split(',');
        for (var optionId of optionIds){
            if (optionId != ""){
                document.getElementById(optionId).style.visibility='visible';
            }
        }
    });

    element.addEventListener("mouseout", function(event) {
        var optionIds = element.dataset.text.split(',');
        for (var optionId of optionIds){
            if (optionId != "" && document.getElementById(optionId).matches(":hover")){
                return;
            }
        }
        for (var optionId of optionIds){
            if (optionId != ""){
                document.getElementById(optionId).style.visibility='hidden';
            }
        }
    });
    return "<span class=\"list-header\" id=\"ghost_" + id + "_" + num + "\" data-text=\"\">" + ghostHtml + "<span>";
}

export function addListOption(parentElement, headerId, content, path, color, num, addButton){
    var headerElement = document.getElementById(headerId);
    var optionIds = headerElement.dataset.text.split(',');
    var id = headerId + "_" + (optionIds[0] == ""? 0:(optionIds.length));
    var html = "<span class=\"list-option\" id=\"" + id + "\" data-text=\"" + headerId + "\">└─</span>";
    parentElement.insertAdjacentHTML("beforeend", html);
    var optionElement = document.getElementById(id);
    var ghostHtml = addButton(optionElement, content, path, color, num);
    if (optionIds[0] == ""){
        optionIds = optionIds.slice(1);
    } else {
        document.getElementById(optionIds[optionIds.length - 1]).firstChild.textContent = "├─";
    }
    optionIds.push(id);
    headerElement.dataset.text = optionIds.join(",");
    const parentRect = parentElement.getBoundingClientRect();
    const rect = headerElement.getBoundingClientRect();
    optionElement.style.left = (rect.left - parentRect.left) + "px";
    optionElement.addEventListener("mouseout", function(event) {
        var optionIds = headerElement.dataset.text.split(',');
        for (var optionId of optionIds){
            if (optionId != "" && document.getElementById(optionId).matches(":hover")){
                return;
            }
        }
        for (var optionId of optionIds){
            if (optionId != ""){
                document.getElementById(optionId).style.visibility='hidden';
            }
        }
    });
    return "<span class=\"list-option\" id=\"ghost_" + id + "\" data-text=\"" + headerId + "\" style=\"left:" + (rect.left - parentRect.left) + "px\">└─" + ghostHtml + "</span>";
}

export async function addVideo(parentElement, width, height, src){
    var absoluteSrc = getAbsolutePath(src);
    const videoContents = await getFileContent(absoluteSrc);
    const videoURL = URL.createObjectURL(videoContents);
    var html = "<video width=\"" + width + "\" height=\"" + height + "\" autoplay><source src=\"" + videoURL + "\" type=\"video/" + src.split(".").pop() + "\"></video>";
    parentElement.insertAdjacentHTML("beforeend", html);
    var ghost = "<img width=\"" + width + "\" height=\"" + height + "\">";
    return ghost;
}

export function calculateDelays(textLength){
    var delay = Math.floor(animationLength / textLength);
    var char_per_tick = 1;
    if (delay == 0){
        char_per_tick = Math.ceil(textLength / animationLength);
    }
    return [delay, char_per_tick];
}

export function isValid(absolute){
    var absoluteSplit = absolute.split('/');
    var index = absoluteSplit.indexOf("");
    while (index >= 0){
        absoluteSplit.splice(index, 1);
        index = absoluteSplit.indexOf("");
    }
    var fileSystem = manifest;
    for (let i = 0; i < absoluteSplit.length; i++){
        if (!fileSystem["is_dir"]){
            return false;
        }
        fileSystem = fileSystem["content"][absoluteSplit[i]];
        if (fileSystem == null){
            return false;
        }
    }
    return true;
}

function getManifestMatches(path, m, regex){
    if (regex.test(path)){
        const cp = { ...m };
        cp["name"] = path;
        return [cp];
    }

    if (!m["is_dir"]){
        return [];
    }
    var matches = [];
    for (const [key, value] of Object.entries(m["content"])){
        const sub_matches = getManifestMatches(path + "/" + key, value, regex);
        for (const val of sub_matches){
            matches.push(val);
        }
    }
    return matches;
}

export function getMatches(regex){
    if (regex == "/"){
        regex = "";
    }
    regex = new RegExp("^" + regex.replaceAll("*", "[^/]*").replaceAll("?", "[^/]") + "$", "");
    return getManifestMatches("", manifest, regex);
}

export function isFile(absolutePath){
    const file = get(absolutePath);
    return !file['is_dir'];
}

export function get(absolutePath){
    var absoluteSplit = absolutePath.split('/');
    var fileSystem = manifest;
    for (let i = 0; i < absoluteSplit.length; i++){
        if (absoluteSplit[i].length > 0){
            if (!fileSystem["is_dir"]){
                return null;
            }
            fileSystem = fileSystem["content"][absoluteSplit[i]];
            if (fileSystem == null){
                return null;
            }
        }
    }
    return fileSystem;
}

export function listObjects(absolutePath){
    var fileSystem = manifest;
    var directoryName = "";
    const fileSplit = absolutePath.split('/');
    for (let i = 0; i < fileSplit.length; i++){
        if (!fileSystem["is_dir"]){
            return [];
        }
        if (fileSplit[i] != ""){
            fileSystem = fileSystem["content"][fileSplit[i]];
        }
        if (fileSystem == null){
            return [];
        }
    }
    var fileList = [];
    for (const [key, value] of Object.entries(fileSystem["content"])){
        fileList.push(key);
    }
    return fileList;
}

export function getAbsolutePath(relative){
    if (relative.startsWith("/")){
        const relSplit = relative.split("/").filter(item => (item != "." && item != ""));
        return relSplit.join("/");
    }
    var index = 0;
    var absoluteSplit = filePath.split("/");
    for (const val of relative.split("/")){
        absoluteSplit.push(val);
    }
    absoluteSplit = absoluteSplit.filter(item => (item != "." && item != ""));
    while (index < absoluteSplit.length){
        if (absoluteSplit[index] == ".."){
            if (index == 0){
                absoluteSplit.splice(index, 1);
            } else {
                absoluteSplit.splice(index - 1, 2);
                index--;
            }
        } else {
            index++;
        }
    }
    return absoluteSplit.join("/");
}

export function getRelativePath(path){
    var absoluteSplit = getAbsolutePath(path).split("/").filter(item => (item != "." && item != ""));
    const fileSplit = getAbsolutePath("/" + filePath).split("/").filter(item => (item != "." && item != ""));
    var relative = "";
    var index = fileSplit.length - 1;
    while (index >= 0 && (index >= absoluteSplit.length || absoluteSplit[index] != fileSplit[index])){
        relative += "../";
        index--;
    }
    absoluteSplit = absoluteSplit.slice(index + 1, absoluteSplit.length);
    relative += absoluteSplit.join("/");
    return relative;
}
