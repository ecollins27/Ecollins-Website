import * as utils from "./utils.js"

var parentDirPath = content_path.split('/').slice(0, -1).join('/');
var parentDirectory = utils.get(parentDirPath);
const element = document.getElementById("text-box");
var file = utils.get(content_path);
var isNew = file == null;
const msg = document.getElementById("msg");
if (!isNew){
    element.textContent = await utils.getFileContent(content_path);
    msg.textContent = "Read " + element.textContent.split("\n").length + " lines";
} else {
    element.textContent = "";
    msg.textContent = "New File";

}
element.focus();

document.getElementById("exit").addEventListener("click", function(event) {
    window.location = document.referrer;
})

document.getElementById("terminal").addEventListener("click", function(event) {
    window.location = '/' + utils.filePath;
});

document.getElementById("home").addEventListener("click", function(event){
    window.location = "/";
});

document.getElementById("about").addEventListener("click", function(event) {
    window.location = "/pages/about/about.txt?display_type=tilde";
});

document.getElementById("projects").addEventListener("click", function(event) {
    window.location = "/pages/projects/projects.txt?display_type=man";
});

document.getElementById("cats").addEventListener("click", function(event) {
    window.location = "/pages/cats/cats.txt?display_type=nano";
});

async function save(){
    if (isNew){
        const file_name = content_path.split('/').pop();
        file = {"name": file_name, "is_dir": false, "read": true, "write": true, "execute": false, "pretty_render": false, "type": "text"};
        parentDirectory["content"][file_name] = file;
        isNew = false;
    }
    await utils.cacheFileContent(content_path, element.value);
    msg.textContent = "Read " + element.textContent.split("\n").length + " lines";
    utils.cacheManifest();
}

element.addEventListener("keydown", async function(event){
    if (event.ctrlKey && (event.key == 'x' || event.key == 'X')){
        event.preventDefault();
        window.location = document.referrer;
        return;
    } else if (event.ctrlKey && (event.key == 'k' || event.key == 'K')){
        event.preventDefault();
        window.location = '/' + utils.filePath;
        return;
    } else if (event.ctrlKey && (event.key == 'j' || event.key == 'J')){
        event.preventDefault();
        window.location = '/';
        return;
    } else if (event.ctrlKey && (event.key == 'a' || event.key == 'A')){
        event.preventDefault();
        window.location = "/pages/about/about.txt?display_type=tilde";
        return;
    } else if (event.ctrlKey && (event.key == 'p' || event.key == 'P')){
        event.preventDefault();
        window.location = "/pages/projects/projects.txt?display_type=man";
        return;
    } else if (event.ctrlKey && (event.key == 'c' || event.key == 'C')){
        event.preventDefault();
        window.location = "/pages/cats/cats.txt?display_type=nano";
        return;
    } else if (event.ctrlKey && (event.key == 's' || event.key == 'S')){
        event.preventDefault();
        await save();
    }
});

window.addEventListener("beforeunload", async function(event){
    await save();
});
