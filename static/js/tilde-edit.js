import * as utils from "./utils.js"

const element = document.getElementById("text-box");
const file = utils.get(content_path);
element.textContent = file['content'];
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

window.addEventListener("beforeunload", function(event){
    file['content'] = element.value;
    utils.cacheManifest();
});
