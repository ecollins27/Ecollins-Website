import * as utils from "./utils.js"

export var terminal_input = document.getElementById("terminal_input_0");
var commandHistory = []
var commandHistoryIndex = []

terminal_input.addEventListener("keydown", function(event) {
    if (event.key == "Tab"){
        event.preventDefault();
        var lastAbsolute = utils.getAbsolutePath(terminal_input.value.split(" ").pop());
        var partial = lastAbsolute.split("/").pop();
        lastAbsolute = lastAbsolute.split("/").slice(0, -1).join("/");
        if (!utils.isValid(lastAbsolute)){
            return;
        }
        var objectList = utils.listObjects(lastAbsolute);
        var intersection = null;
        for (let i = objectList.length - 1; i >= 0; i--){
            if (!objectList[i].startsWith(partial)){
                objectList.splice(i, 1);
                continue;
            }
            if (intersection == null){
                intersection = objectList[i];
            } else {
                var index = 0;
                while (index < intersection.length && index < objectList[i].length && intersection[index] == objectList[i][index]){
                    index++;
                }
                intersection = intersection.substring(0, index);
            }
        }
        terminal_input.value += intersection.substring(partial.length);
    } else if (event.key == "ArrowUp"){
            event.preventDefault();
            if (commandHistoryIndex > 0){
                commandHistoryIndex--;
                terminal_input.value = commandHistory[commandHistoryIndex];
            }
        } else if (event.key == "ArrowDown"){
            event.preventDefault();
            if (commandHistoryIndex < commandHistory.length){
                commandHistoryIndex++;
                terminal_input.value = commandHistoryIndex == commandHistory.length? "":commandHistory[commandHistoryIndex];
            }
        }
});
export const terminal_form = document.getElementById("terminal_form");
var terminalNum = 0;
var defaultFileDisplay = "";
var text_extensions = [".txt", ".css", ".html", ".js", ".raw", ".py", ".wsgi", ".sh"];

export function setDefaultFileDisplay(dt){
    defaultFileDisplay = dt;
}

var commands = {};

function executeCd(commandSplit){
    if (commandSplit.length == 1){
        window.location = '/';
        return ["", path, true];
    }
    var commandOutput;
    var path = utils.filePath;
    var absolutePath = utils.getAbsolutePath(commandSplit[1]);
    if (!utils.isValid(absolutePath) || utils.isFile(absolutePath)){
        commandOutput = "Directory /" + absolutePath + " does not exist";
    } else {
        var fileDisplay = defaultFileDisplay;
        defaultFileDisplay = "";
        if (absolutePath == ""){
            window.location = "/";
            return [commandOutput, path, true];
        } else {
            if (fileDisplay == ""){
                window.location = '/' + absolutePath;
            } else {
                window.location = '/' + absolutePath + "/" + fileDisplay;
            }
            return [commandOutput, path, true];
        }
    }
    return [commandOutput, path, false];
}
commands["cd"] = executeCd;

function executeLs(commandSplit){
    var commandOutput = "";
    var path = utils.filePath;
    var verbose = false;
    var regex = null;
    var absolute = false;
    for (let i = 1; i < commandSplit.length; i++){
        if (commandSplit[i] == '-l'){
            verbose = true;
        } else {
            absolute = commandSplit[i].startsWith("/");
            regex = "/" + utils.getAbsolutePath(commandSplit[i]);
        }
    }
    var matches;
    if (regex == null){
        matches = [utils.get(path)];
        if (matches[0] == null){
            return ["", path, false];
        }
    } else {
        matches = utils.getMatches(regex);
    }
    if (matches.length <= 0){
        return ["No directory or file matching " + regex + " exists", path, false];
    }
    var dirs = [];
    var file_name;
    for (const file of matches){
        if (file["is_dir"]){
            dirs.push(file);
            continue;
        } else {
            if (verbose){
                commandOutput += "-" + (file["read"]? "r":"-") + (file["write"]? "w":"-") + (file["execute"]? "x":"-");
                commandOutput += " root ";
            }
            file_name = absolute? file["name"]:utils.getRelativePath(file["name"]);
            if (file["execute"]){
                commandOutput += "{c#00ff00}" + file_name + "{c#00ff00}";
            } else {
                commandOutput += file_name;
            }
            commandOutput += verbose? "\n":"  ";
        }
    }
    if (dirs.length <= 0){
        return [commandOutput, path, false];
    }
    if (commandOutput.length > 0){
        commandOutput += verbose? "\n":"\n\n";
    }
    for (const file of dirs){
        if (dirs.length > 1){
            file_name = absolute? file["name"]:utils.getRelativePath(file["name"]);
            if (file_name.length <= 0){
                file_name = ".";
            }
            commandOutput += file_name + ":\n";
        }
        for (const [key, value] of Object.entries(file["content"])){
            if (verbose){
                commandOutput += (value["is_dir"]? "d":"-") + (value["read"]? "r":"-") + (value["write"]? "w":"-") + (value["execute"]? "x":"-");
                commandOutput += " root ";
            }
            if (value["is_dir"]){
                commandOutput += "{c#0398fc}";
            } else if (value['execute']){
                commandOutput += "{c#00ff00}";
            }
            commandOutput += key;
            if (value["is_dir"]){
                commandOutput += "{c#0398fc}";
            } else if (value['execute']){
                commandOutput += "{c#00ff00}";
            }
            commandOutput += verbose? "\n":"  ";
        }
        commandOutput += "\n\n";
    }
    return [commandOutput.length <= 2? "":commandOutput.substring(0, commandOutput.length - 2), path, false];
}
commands["ls"] = executeLs;

function getNextHTML(commandOutput, num, path){
    commandOutput = commandOutput.replaceAll("\"", "&quot;");
    var html = "<div class=\"typewriter\">\n<span id=\"ghost_output_" + numLines + "\" class=\"ghost\">" + commandOutput + "</span>\n<span id=\"output_" + numLines + "\" class=\"terminal_content\" data-text=\"" + commandOutput +"\"></span>\n</div>\n";
    html += "<span id=\"header_" + (num + 1) + "\" class=\"terminal_header\">root@ehrencollins.org<span style=\"color: #ffffff;\">:</span><span style=\"color:#0077ff;\">/" + path + "</span><span style=\"color:#ffffff;\">$</span></span>\n"
    html += "<input type=\"text\" id=\"terminal_input_" + terminalNum + "\" name=\"textbox\" autocomplete=\"off\" size=100>";
    return html;
}

function executeNano(commandSplit){
    var commandOutput;
    var path = utils.filePath;
    if (commandSplit.length != 2){
        commandOutput = "command nano requires exactly 1 argument";
    } else {
        var absolutePath = utils.getAbsolutePath(commandSplit[1]);
        const file = utils.get(absolutePath);
        if (file == null){
            window.location = "/" + absolutePath + "?display_type=nano-edit";
            return [commandOutput, path, true];
        } else if (file["is_dir"]){
            return [absolutePath + " is not a file", path, false];
        }
        if (file["type"] != "text"){
            return ["File /" + absolutePath + " is not a text file", path, false];
        } else if (!file["read"]){
            return ["User does not have read permissions for /" + absolutePath, path, false];
        }
        var directory = absolutePath.split('/').pop();
        if (!file["write"] || file["pretty_render"]){
            window.location = "/" + absolutePath + "?display_type=nano";
        } else {
            window.location = "/" + absolutePath + "?display_type=nano-edit";
        }
        return [commandOutput, path, true];
    }
    return [commandOutput, path, false];
}
commands["nano"] = executeNano;

function executeTilde(commandSplit){
    var commandOutput;
    var path = utils.filePath;
    if (commandSplit.length != 2){
        commandOutput = "command tilde requires exactly 1 argument";
    } else {
        var absolutePath = utils.getAbsolutePath(commandSplit[1]);
        if (!utils.isValid(absolutePath)){
            return ["File /" + absolutePath + " does not exist", path, false];
        } else if (!utils.isFile(absolutePath)){
            return [absolutePath + " is not a file", path, false];
        }
        const file = utils.get(absolutePath);
        if (file["type"] != "text"){
            return ["File /" + absolutePath + " is not a text file", path, false];
        } else if (!file["read"]){
            return ["User does not have read permissions for /" + absolutePath, path, false];
        }
        var directory = absolutePath.split('/').pop();
        if (!file["write"] || file["pretty_render"]){
            window.location = "/" + absolutePath + "?display_type=tilde";
        } else {
            window.location = "/" + absolutePath + "?display_type=tilde-edit";
        }
        return [commandOutput, path, true];
    }
    return [commandOutput, path, false];
}
commands["tilde"] = executeTilde;

function executeCat(commandSplit){
    var path = utils.filePath;
    if (commandSplit.length > 2){
        return ["command cat requires exactly 1 argument", path, false];
    }
    var absolutePath = utils.getAbsolutePath(commandSplit[1]);
    if (!utils.isValid(absolutePath)) {
        return ["File /" + absolutePath + " does not exist", path, false];
    }
    var text_file = false;
    for (let i = 0; i < text_extensions.length; i++){
        if (absolutePath.endsWith(text_extensions[i])){
            text_file = true;
        }
    }
    const file = utils.get(absolutePath);
    if (file["type"] != "text"){
        return ["File /" + absolutePath + " is not a text file", path, false];
    }
    if (!file["read"]){
        return ["User does not have read permissions for /" + absolutePath, path, false];
    }
    const text = file["pretty_render"] + "-" + file["content"]
    const div = document.createElement("div");
    div.textContent = text;
    return [div.innerHTML, path, false];
}
commands["cat"] = executeCat;

function executeReset(commandSplit){
    var path = utils.filePath;
    var confirmed = false;
    for (let i = 1; i < commandSplit.length; i++){
        if (commandSplit[i] == "-y"){
            confirmed = true;
            break;
        }
    }
    if (confirmed){
        localStorage.clear();
        window.location = "/";
        return ["", path, true];
    } else {
        return ["To confirm reset, run \"reset -y\"", path, false];
    }
}
commands["reset"] = executeReset;

function executeDownload(commandSplit){
    var commandOutput;
    if (commandSplit.length == 1){
        commandOutput = "command download requires exactly 1 argument"
    } else {
        var absolutePath = utils.getAbsolutePath(commandSplit[1]);
        if (!utils.isValid(absolutePath)){
            commandOutput = "File " + absolutePath + " does not exist";
        } else if (!utils.isFile(absolutePath)){
            commandOutput = "/" + absolutePath + " is not a file";
        } else {
            window.open("/api/download/" + absolutePath, '_blank').focus();
            commandOutput = "File /" + absolutePath + " successfully downloaded";
        }
    }
    return [commandOutput, utils.filePath, false];
}
commands["download"] = executeDownload;

function executeEcho(commandSplit){
    var commandOutput;
    if (commandSplit.length > 1){
        commandOutput = commandSplit.slice(1, commandSplit.length).join(" ").replaceAll("\"", "").replace("\'", "");
    } else {
        commandOutput = "";
    }
    return [commandOutput, utils.filePath, false];
}
commands["echo"] = executeEcho;

function recursiveRemove(path, file, verbose){
    var commandOutput = "";
    for (const [key, value] of Object.entries(file["content"])){
        if (value["is_dir"]){
            commandOutput += recursiveRemove(path + "/" + key, value, verbose);
        }
        if (!value["write"]){
            commandOutput += "Cannot delete write protected file \"" + path + "/" + key + "\"\n";
        } else {
            delete file["content"][key];
            if (verbose){
                commandOutput += "Removed " + path + "/" + key + "\n";
            }
        }
    }
    return commandOutput;
}

function executeRm(commandSplit){
    var commandOutput = "";
    var r = false, v = false;
    var regex = "";
    for (let i = 1; i < commandSplit.length; i++){
        if (commandSplit[i].startsWith("-")){
            r = r || commandSplit[i].includes("r");
            v = v || commandSplit[i].includes("v");
        } else {
            regex = "/" + utils.getAbsolutePath(commandSplit[i]);
        }
    }
    if (regex == null){
        return ["At least one file or directory must be specified", utils.filePath, false];
    }
    const matches = utils.getMatches(regex);
    var file_name;
    var parentDir;
    for (const file of matches){
        if (!file["write"]){
            commandOutput += "Cannot delete write protected file \"" + file["name"] + "\"\n";
            continue;
        }
        if (file["is_dir"]){
            if (!r){
                commandOutput += "Cannot delete directory \"" + file["name"] + "\"\n";
            } else {
                commandOutput += recursiveRemove(file["name"], file, v);
                file_name = file["name"].split("/").pop();
                parentDir = utils.get("/" + file["name"].split("/").slice(0, -1).join("/"));
                delete parentDir["content"][file_name];
                if (v){
                    commandOutput += "Removed " + (file["name"] == ""? "/":file["name"]) + "\n";
                }
            }
        } else {
            file_name = file["name"].split("/").pop();
            parentDir = utils.get("/" + file["name"].split("/").slice(0, -1).join("/"));
            delete parentDir["content"][file_name];
            if (v){
                commandOutput += "Removed " + file["name"] + "\n";
            }
        }
    }
    utils.cacheManifest();
//    if (r && f && rootDir){
//        commandOutput = "{v640,480,/.misc/Rick-Astley-Never-Gonna-Give-You.mp4}\nNice try ;)";
//    } else {
//        commandOutput = "Unable to delete write-protected files";
//    }
    return [commandOutput, utils.filePath, false];
}
commands["rm"] = executeRm;

function executeMkDir(commandSplit){
    if (commandSplit.length != 2){
        return ["mkdir requires exactly one parameter", utils.filePath, false];
    }
    const dirLocation = utils.getAbsolutePath(commandSplit[1]);
    const dirName = dirLocation.split("/").pop();
    const parentDir = utils.get("/" + dirLocation.split("/").slice(0, -1).join("/"));
}

function executeTest(commandSplit){
    const regex = "/" + utils.getAbsolutePath(commandSplit[1]);
    const matches = utils.getMatches(regex);
    var commandOutput = "";
    for (let i = 0; i < matches.length; i++){
        commandOutput += utils.getRelativePath(matches[i]["name"]) + "\n";
    }
    return [commandOutput, utils.filePath, false];
}
commands["test"] = executeTest;

commands["neofetch"] = (commandSplit) => {return [utils.get("/home.txt")["content"], utils.filePath, false];};
commands["home"] = (commandSplit) => { return executeCd(["cd", "/"]); };
commands["visitors"] = (commandSplit) => { return ["{c#ffff00}" + visits + "{c#ffff00} people have visited this website!", utils.filePath, false]; };
commands["help"] = (commandSplit) => { return ["This website simulates a Linux kernel.  Basic commands such as cd, ls, cat, nano, and neofetch are all the valid commands and operate as intended.\n\nThe following custom commands are also included:\n\n{c#ffff00}home{c#ffff00} - returns to the home page\n{c#ffff00}visitors{c#ffff00} - displays the number of visits to the site's homepage\n{c#ffff00}download{c#ffff00} - downloads the specified file\n\nNaturally, the kernel contains a number of easter eggs.  How many can you find?", utils.filePath, false]; };
commands["clear"] = (commandSplit) => { return executeCd(["cd", "/" + utils.filePath]); };
commands["vim"] = (commandSplit) => { window.location = "/.misc/no.txt?display_type=nano"; return ["", utils.filePath, true]; };
commands["vi"] = commands["vim"];
commands["shutdown"] = (commandSplit) => { window.location = "/crash"; return ["", utils.filePath, true]; };

export function executeCommand(command){
    commandHistory.push(command);
    commandHistoryIndex = commandHistory.length;
    var commandSplit = command.split(" ");
    terminal_input.readOnly = true;
    terminal_input.disabled = true;
    terminalNum++;
    var commandOutput;
    var path = utils.filePath;
    var end = false;
    if (commandSplit[0] == "sudo"){
        commandSplit = commandSplit.slice(1);
    }
    if (commandSplit.length == 0) {
        commandOutput = "";
    }
    if (!Object.hasOwn(commands, commandSplit[0])){
        commandOutput = commandSplit[0] + ": command not found";
    } else {
        [commandOutput, path, end] = commands[commandSplit[0]](commandSplit);
    }
    if (end){
        return null;
    }
    terminalNum++;
    terminal_form.insertAdjacentHTML("beforeend", getNextHTML(commandOutput, numLines, path));
    terminal_input = document.getElementById("terminal_input_" + terminalNum);
    terminal_input.addEventListener("keydown", function(event) {
        if (event.key == "Tab"){
            event.preventDefault();
            var lastAbsolute = utils.getAbsolutePath(terminal_input.value.split(" ").pop());
            var partial = lastAbsolute.split("/").pop();
            lastAbsolute = lastAbsolute.split("/").slice(0, -1).join("/");
            if (!utils.isValid(lastAbsolute)){
                return;
            }
            var objectList = utils.listObjects(lastAbsolute);
            var intersection = null;
            for (let i = objectList.length - 1; i >= 0; i--){
                if (!objectList[i].startsWith(partial)){
                    objectList.splice(i, 1);
                    continue;
                }
                if (intersection == null){
                    intersection = objectList[i];
                } else {
                    var index = 0;
                    while (index < intersection.length && index < objectList[i].length && intersection[index] == objectList[i][index]){
                        index++;
                    }
                    intersection = intersection.substring(0, index);
                }
            }
            terminal_input.value += intersection.substring(partial.length);
        } else if (event.key == "ArrowUp"){
            event.preventDefault();
            if (commandHistoryIndex > 0){
                commandHistoryIndex--;
                terminal_input.value = commandHistory[commandHistoryIndex];
            }
        } else if (event.key == "ArrowDown"){
            event.preventDefault();
            if (commandHistoryIndex < commandHistory.length){
                commandHistoryIndex++;
                terminal_input.value = commandHistoryIndex == commandHistory.length? "":commandHistory[commandHistoryIndex];
            }
        }
    });
    numLines++;
    return true;
}
