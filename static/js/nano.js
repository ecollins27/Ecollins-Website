import * as utils from "./utils.js"

function addButton(parentElement, content, path, color, num){
    var html = "<span id=\"" + content + "\" class=\"button\" style=\"color:" + color + ";\">" + content + "</span>";
    parentElement.insertAdjacentHTML("beforeend", html);
    var buttonElement = document.getElementById(content);
    if (path.startsWith("http")){
        buttonElement.addEventListener("click", function(event){
            window.open(path, '_blank').focus();
        });
    } else {
        var absolutePath = utils.getAbsolutePath(path);
        buttonElement.addEventListener("click", function(event){
            window.location = "/" + absolutePath;
        });
    }
    return html;
}

async function fillContent(element, text, current_color, current_size, delay, char_per_tick, index, pretty){
    if (index < text.length) {
        var color = current_color;
        var size = current_size;
        for (let i = 0; i < char_per_tick; i++){
            if (index >= text.length){
                break;
            }
            var character = text[index];
            if (character == '{' && pretty){
                close = text.indexOf("}", index + 2);
                var data = text.substring(index + 2, close).split(",");
                var elementType = text[index + 1];
                index = close;
                if (elementType == 'b'){
                    addButton(element, data[0], data[1], data[2], 0);
                } else if (elementType == 'i'){
                    await utils.addImage(element, data[0], data[1], data.slice(2).join(','));
                } else if (elementType == 'v'){
                    await utils.addVideo(element, data[0], data[1], data[2]);
                } else if (elementType == 'c'){
                    if (data[0] == color){
                        color = null;
                    } else {
                        color = data[0];
                    }
                    if (data.length > 1){
                        if (data[1] == size){
                            size = null;
                        } else {
                            size = data[1];
                        }
                    }
                } else if (elementType == 'h'){
                    if (data.length == 3){
                        utils.addListHeader(element, data[0], data[1], data[2], 0);
                    } else {
                        utils.addListHeaderWithButton(element, data[0], data[1], data[2], data[3], 0, addButton);
                    }
                } else if (elementType == 'o'){
                    utils.addListOption(element, data[0] + "_0", data[1], data[2], data[3], 0, addButton);
                }
            } else if (color != null){
                element.insertAdjacentHTML("beforeend", "<span style=\"color:" + color + ";" + (size == null? "":("font-size:" + size + "pt;")) + "\">" + character + "</span>");
            } else {
                element.insertAdjacentHTML("beforeend", character);
            }
            index++;
        }
        setTimeout(fillContent, delay, element, text, color, size, delay, char_per_tick, index, pretty);
    }
}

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

var element = document.getElementById("content");
element.addEventListener("keydown", function(event){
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
    }
});
element.focus();
const file = utils.get(content_path);
if (file == null){
    utils.display404();
} else {
    var text = await utils.getFileContent(content_path);
    var [delay, char_per_tick] = utils.calculateDelays(text.length);
    setTimeout(fillContent, 100, element, text, null, null, delay, char_per_tick, 0, file['pretty_render']);
}
