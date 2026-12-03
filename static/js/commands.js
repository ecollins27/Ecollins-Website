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
        if (intersection != null){
            terminal_input.value += intersection.substring(partial.length);
        }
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
var command_desc = {};

async function executeCd(commandSplit){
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
command_desc["cd"] = "Change Directory";

async function executeLs(commandSplit){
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
command_desc["ls"] = "List items in a directory";

function getNextHTML(commandOutput, num, path){
    commandOutput = commandOutput.replaceAll("\"", "&quot;");
    var html = "<div class=\"typewriter\">\n<span id=\"ghost_output_" + numLines + "\" class=\"ghost\">" + commandOutput + "</span>\n<span id=\"output_" + numLines + "\" class=\"terminal_content\" data-text=\"" + commandOutput +"\"></span>\n</div>\n";
    html += "<span id=\"header_" + (num + 1) + "\" class=\"terminal_header\">root@ehrencollins.org<span style=\"color: #ffffff;\">:</span><span style=\"color:#0077ff;\">/" + path + "</span><span style=\"color:#ffffff;\">$</span></span>\n"
    html += "<input type=\"text\" id=\"terminal_input_" + terminalNum + "\" name=\"textbox\" autocomplete=\"off\" size=100>";
    return html;
}

async function executeNano(commandSplit){
    var commandOutput;
    var path = utils.filePath;
    var raw = false;
    var absolutePath = null;
    for (let i = 1; i < commandSplit.length; i++){
        if (commandSplit[i].startsWith("-")){
            raw = raw || commandSplit[i].includes("r");
        } else {
            absolutePath = utils.getAbsolutePath(commandSplit[i]);
        }
    }
    if (absolutePath == null){
        return ["No file specified", utils.filePath, false];
    }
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
    if (!raw && (!file["write"] || file["pretty_render"])){
        window.location = "/" + absolutePath + "?display_type=nano";
    } else {
        window.location = "/" + absolutePath + "?display_type=nano-edit";
    }
    return [commandOutput, path, true];
}
commands["nano"] = executeNano;
command_desc["nano"] = "View or edit a file in the nano text editor";

async function executeTilde(commandSplit){
    var commandOutput;
    var path = utils.filePath;
    var raw = false;
    var absolutePath = null;
    for (let i = 1; i < commandSplit.length; i++){
        if (commandSplit[i].startsWith("-")){
            raw = raw || commandSplit[i].includes("r");
        } else {
            absolutePath = utils.getAbsolutePath(commandSplit[i]);
        }
    }
    if (absolutePath == null){
        return ["No file specified", utils.filePath, false];
    }
    const file = utils.get(absolutePath);
    if (file == null){
        window.location = "/" + absolutePath + "?display_type=tilde-edit";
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
    if (!raw && (!file["write"] || file["pretty_render"])){
        window.location = "/" + absolutePath + "?display_type=tilde";
    } else {
        window.location = "/" + absolutePath + "?display_type=tilde-edit";
    }
    return [commandOutput, path, true];
}
commands["tilde"] = executeTilde;
command_desc["tilde"] = "View or edit a file in the tilde text editor";

async function executeCat(commandSplit){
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
    const content = await utils.getFileContent(absolutePath);
    const text = file["pretty_render"] + "-" + content;
    const div = document.createElement("div");
    div.textContent = text;
    return [div.innerHTML, path, false];
}
commands["cat"] = executeCat;
command_desc["cat"] = "Print the contents of a file to the terminal";

async function executeReset(commandSplit){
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
        utils.clearDatabase().then(() => {
            window.location = "/";
        });
        return ["", path, true];
    } else {
        return ["To confirm reset, run \"reset -y\"", path, false];
    }
}
commands["reset"] = executeReset;
command_desc["reset"] = "Discard all local changes reset the file tree to default";

async function executeDownload(commandSplit){
    var commandOutput;
    if (commandSplit.length == 1){
        commandOutput = "command download requires exactly 1 argument"
    } else {
        var absolutePath = utils.getAbsolutePath(commandSplit[1]);
        var file = utils.get(absolutePath);
        if (file == null){
            commandOutput = "File " + absolutePath + " does not exist";
        } else if (file["is_dir"]){
            commandOutput = "/" + absolutePath + " is not a file";
        } else {
            const filename = absolutePath.split("/").pop();
            var blob;
            const raw_content = await utils.getFileContent(absolutePath);
            if (file["type"] == "text"){
                blob = new Blob([raw_content], {type: "text/plain"});
            } else {
                const bytes = Uint8Array.fromBase64(raw_content);
                blob = new Blob([bytes], {type: file["full_type"]})
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            a.click();

            URL.revokeObjectURL(url);
            commandOutput = "File /" + absolutePath + " successfully downloaded";
        }
    }
    return [commandOutput, utils.filePath, false];
}
commands["download"] = executeDownload;
command_desc["download"] = "Download a given file";

async function executeUpload(commandSplit){
    var done = null;
    const fileInput = document.getElementById("upload");
    var commandOutput = "";
    fileInput.click();
    const listener = new Promise((resolve) => {
        fileInput.addEventListener('change', (event) => resolve(event), { once: true });
    });
    const event = await listener;
    const parentDir = utils.get("/" + utils.filePath);
    for (const file of event.target.files){
        const filePath = "/" + utils.getAbsolutePath("/" + utils.filePath + "/" + file.name);
        if (Object.hasOwn(parentDir["content"], file.name)){
            commandOutput += filePath + " already exists\n";
            continue;
        }
        const packet = {"name": file.name, "read": true, "write": true, "execute": false, "is_dir": false, "type": file.type.split("/")[0], "full_type": file.type, "pretty_render": false};
        var content;
        if (packet["type"] == "text"){
            content = await file.text();
        } else {
            const buffer = await file.arrayBuffer();
            const bytes = new Uint8Array(buffer);
            content = bytes.toBase64();
        }
        console.log(typeof content);
        parentDir["content"][file.name] = packet;
        await utils.cacheFileContent(filePath, content);
        utils.cacheManifest();
        commandOutput += filePath + " successfully uploaded\n";
    }
    return [commandOutput, utils.filePath, false];
}
commands["upload"] = executeUpload;
command_desc["upload"] = "Upload a local file";

async function executeEcho(commandSplit){
    var commandOutput;
    if (commandSplit.length > 1){
        commandOutput = commandSplit.slice(1, commandSplit.length).join(" ").replaceAll("\"", "").replace("\'", "");
    } else {
        commandOutput = "";
    }
    return [commandOutput, utils.filePath, false];
}
commands["echo"] = executeEcho;
command_desc["echo"] = "Echo a given input";

async function recursiveRemove(path, file, verbose){
    var commandOutput = "";
    for (const [key, value] of Object.entries(file["content"])){
        if (value["is_dir"]){
            const subOutput = await recursiveRemove(path + "/" + key, value, verbose);
            commandOutput += subOutput;
            if (subOutput.includes("Cannot delete write protected file")){
                continue;
            }
        }
        if (!value["write"]){
            commandOutput += "Cannot delete write protected file \"" + path + "/" + key + "\"\n";
        } else {
            delete file["content"][key];
            await utils.removeFileContent(path + "/" + key);
            if (verbose){
                commandOutput += "Removed " + path + "/" + key + "\n";
            }
        }
    }
    return commandOutput;
}

async function executeRm(commandSplit){
    var commandOutput = "";
    var r = false, v = false;
    var regex = null;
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
                const subOutput = await recursiveRemove(file["name"], file, v);
                commandOutput += subOutput;
                if (!subOutput.includes("Cannot delete write protected file")){
                    file_name = file["name"].split("/").pop();
                    parentDir = utils.get("/" + file["name"].split("/").slice(0, -1).join("/"));
                    delete parentDir["content"][file_name];
                    if (v){
                        commandOutput += "Removed " + (file["name"] == ""? "/":file["name"]) + "\n";
                    }
                }
            }
        } else {
            file_name = file["name"].split("/").pop();
            parentDir = utils.get("/" + file["name"].split("/").slice(0, -1).join("/"));
            delete parentDir["content"][file_name];
            await utils.removeFileContent(file["name"]);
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
command_desc["rm"] = "Remove files and/or directories";

async function executeMkDir(commandSplit){
    if (commandSplit.length != 2){
        return ["mkdir requires exactly one parameter", utils.filePath, false];
    }
    const dirLocation = utils.getAbsolutePath(commandSplit[1]);
    const dirName = dirLocation.split("/").pop();
    const parentDir = utils.get("/" + dirLocation.split("/").slice(0, -1).join("/"));
    if (!parentDir["write"]){
        return ["Cannot make directory in write protected directory", utils.filePath, false];
    }
    var dir_file = {"name": dirName, "is_dir": true, "read": true, "write": true, "execute": true, "content": {}};
    parentDir["content"][dirName] = dir_file;
    utils.cacheManifest();
    return ["", utils.filePath, false];
}
commands["mkdir"] = executeMkDir;
command_desc["mkdir"] = "Make a directory";

async function executeCp(commandSplit){
    var commandOutput = "";
    var r = false, v = false;
    var regex = null;
    var destinationPath = null;
    for (let i = 1; i < commandSplit.length; i++){
        if (commandSplit[i].startsWith("-")){
            r = r || commandSplit[i].includes("r");
            v = v || commandSplit[i].includes("v");
        } else if (regex == null){
            regex = "/" + utils.getAbsolutePath(commandSplit[i]);
        } else {
            destinationPath = utils.getAbsolutePath(commandSplit[i]);
        }
    }
    if (regex == null){
        return ["At least one source file or directory must be specified", utils.filePath, false];
    } else if (destinationPath == null){
        return ["A destination file or directory must be specified", utils.filePath, false];
    }
    const matches = utils.getMatches(regex);
    if (matches.length <= 0){
        return ["At least one source file or directory must be specified", utils.filePath, false];
    }
    const dest_file = utils.get(destinationPath);
    var parentDir;
    var file_name;
    if (dest_file != null && dest_file["is_dir"]){
        parentDir = dest_file;
        file_name = null;
    } else if (dest_file != null){
        if (!dest_file["write"]){
            return ["Cannot copy to write protected file", utils.filePath, false];
        }
        parentDir = utils.get(destinationPath.split("/").slice(0, -1).join("/"));
        file_name = destinationPath.split("/").pop();
    } else {
        parentDir = utils.get(destinationPath.split("/").slice(0, -1).join("/"));
        if (parentDir == null){
            return ["Parent directory /" + destinationPath.split("/").slice(0, -1).join("/") + " does not exist", utils.filePath, false];
        }
        file_name = destinationPath.split("/").pop();
    }
    if (file_name != null && matches.length > 1){
        return ["Cannot copy more than one file to " + file_name, utils.filePath, false];
    }
    var commandOutput = "";
    for (const file of matches){
        if (file["is_dir"] && !r){
            commandOutput += "Cannot copy directory " + file["name"] + "\n";
            continue;
        }
        var name = file_name == null? file["name"].split("/").pop(): file_name;
        if (file_name == null){
            var name = file["name"].split("/").pop();
        }
        if (Object.hasOwn(parentDir["content"], name) && !parentDir["content"][name]["write"]){
            commandOutput += "Cannot overwrite write protected file " + file["name"] + "/" + name + "\n";
            continue;
        }
        parentDir["content"][name] = structuredClone(file);
        parentDir["content"][name]["name"] = name;
        if (v){
            commandOutput += "Copied " + file["name"] + "\n";
        }
    }
    utils.cacheManifest();
    return [commandOutput, utils.filePath, false];
}
commands["cp"] = executeCp;
command_desc["cp"] = "Copy files and/or directories";


async function executeMv(commandSplit){
    var commandOutput = "";
    var r = false, v = false;
    var regex = null;
    var destinationPath = null;
    for (let i = 1; i < commandSplit.length; i++){
        if (commandSplit[i].startsWith("-")){
            r = r || commandSplit[i].includes("r");
            v = v || commandSplit[i].includes("v");
        } else if (regex == null){
            regex = "/" + utils.getAbsolutePath(commandSplit[i]);
        } else {
            destinationPath = utils.getAbsolutePath(commandSplit[i]);
        }
    }
    if (regex == null){
        return ["At least one source file or directory must be specified", utils.filePath, false];
    } else if (destinationPath == null){
        return ["A destination file or directory must be specified", utils.filePath, false];
    }
    const matches = utils.getMatches(regex);
    if (matches.length <= 0){
        return ["At least one source file or directory must be specified", utils.filePath, false];
    }
    const dest_file = utils.get(destinationPath);
    var parentDir;
    var file_name;
    if (dest_file != null && dest_file["is_dir"]){
        parentDir = dest_file;
        file_name = null;
    } else if (dest_file != null){
        if (!dest_file["write"]){
            return ["Cannot move to write protected file", utils.filePath, false];
        }
        parentDir = utils.get(destinationPath.split("/").slice(0, -1).join("/"));
        file_name = destinationPath.split("/").pop();
    } else {
        parentDir = utils.get(destinationPath.split("/").slice(0, -1).join("/"));
        if (parentDir == null){
            return ["Parent directory /" + destinationPath.split("/").slice(0, -1).join("/") + " does not exist", utils.filePath, false];
        }
        file_name = destinationPath.split("/").pop();
    }
    if (file_name != null && matches.length > 1){
        return ["Cannot move more than one file to " + file_name, utils.filePath, false];
    }
    var commandOutput = "";
    for (const file of matches){
        if (file["is_dir"] && !r){
            commandOutput += "Cannot move directory " + file["name"] + "\n";
            continue;
        }
        var name = file_name == null? file["name"].split("/").pop(): file_name;
        if (file_name == null){
            var name = file["name"].split("/").pop();
        }
        if (!file["write"]){
            commandOutput += "Cannot move write protected file " + file["name"] + "/" + name + "\n";
            continue;
        } else if (Object.hasOwn(parentDir["content"], name) && !parentDir["content"][name]["write"]){
            commandOutput += "Cannot overwrite write protected file " + file["name"] + "/" + name + "\n";
            continue;
        }
        parentDir["content"][name] = structuredClone(file);
        parentDir["content"][name]["name"] = name;
        await utils.removeFileContent(file["name"]);
        const old_file_name = file["name"].split("/").pop();
        delete utils.get(file["name"].split("/").slice(0, -1).join("/"))["content"][old_file_name];
        if (v){
            commandOutput += "Moved " + file["name"] + "\n";
        }
    }
    utils.cacheManifest();
    return [commandOutput, utils.filePath, false];
}
commands["mv"] = executeMv;
command_desc["mv"] = "Move files and/or directories";

async function executeSetRender(commandSplit){
    if (commandSplit.length < 3){
        return ["set-render requires exactly 2 arguments", utils.filePath, false];
    }
    const absolutePath = utils.getAbsolutePath(commandSplit[1]);
    const set_value = commandSplit[2].trim().toLowerCase();
    const file = utils.get(absolutePath);
    if (file == null || file["is_dir"]){
        return ["/" + absolutePath + " does not exist or is a directory", utils.filePath, false];
    } else if (file["type"] != "text"){
        return ["/" + absolutePath + " is not a text file", utils.filePath, false];
    } else if (!(set_value === "true" || set_value === "false")){
        return ["Invalid render value \"" + set_value + "\".  Value must be a boolean.", utils.filePath, false];
    }
    file["pretty_render"] = set_value === "true";
    utils.cacheManifest();
    return ["", utils.filePath, false];
}
commands["set-render"] = executeSetRender;
command_desc["set-render"] = "Set render behavior of text file";

async function executeTest(commandSplit){
    const regex = "/" + utils.getAbsolutePath(commandSplit[1]);
    const matches = utils.getMatches(regex);
    var commandOutput = "";
    for (let i = 0; i < matches.length; i++){
        commandOutput += utils.getRelativePath(matches[i]["name"]) + "\n";
    }
    return [commandOutput, utils.filePath, false];
}
//commands["test"] = executeTest;
//command_desc["test"] = "For testing purposes";

async function executeCommandList(commandSplit){
    var command_list = [];
    for (const [key, value] of Object.entries(commands)){
        command_list.push(key);
    }
    command_list.sort();
    var commandOutput = "";
    for (const command of command_list){
        commandOutput += "{c#ffff00}" + command + "{c#ffff00} - " + command_desc[command] + "\n";
    }
    return [commandOutput, utils.filePath, false];
}
commands["commands"] = executeCommandList;
command_desc["command"] = "Lists all commands";

commands["neofetch"] = async (commandSplit) => {return [await utils.getFileContent("/home.txt"), utils.filePath, false];};
command_desc["neofetch"] = "Display home page contents";
commands["home"] = (commandSplit) => { return executeCd(["cd", "/"]); };
command_desc["home"] = "Return to home page";
commands["visitors"] = (commandSplit) => { return ["{c#ffff00}" + visits + "{c#ffff00} people have visited this website!", utils.filePath, false]; };
command_desc["visitors"] = "Display site's total visitor count";
commands["help"] = async (commandSplit) => { return [await utils.getFileContent("/help.txt"), utils.filePath, false] };
command_desc["help"] = "Display basic help information";
commands["clear"] = (commandSplit) => { return executeCd(["cd", "/" + utils.filePath]); };
command_desc["clear"] = "Clear terminal";
commands["vim"] = (commandSplit) => { window.location = "/.misc/no.txt?display_type=nano"; return ["", utils.filePath, true]; };
command_desc["vim"] = "View or edit a file in the nano text editor";
commands["vi"] = commands["vim"];
command_desc["vi"] = command_desc["vim"];
commands["shutdown"] = (commandSplit) => { window.location = "/crash"; return ["", utils.filePath, true]; };
command_desc["shutdown"] = "Would not recommend";

export async function executeCommand(command){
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
        const execPath = utils.getAbsolutePath(commandSplit[0]);
        const executable = utils.get(execPath);
        if (executable == null || !executable['execute']){
            commandOutput = commandSplit[0] + ": command not found";
        } else {
            window.location = "/" + execPath + "?execution_type=js"
            end = true;
        }
    } else {
        [commandOutput, path, end] = await commands[commandSplit[0]](commandSplit);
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
            if (intersection != null){
                terminal_input.value += intersection.substring(partial.length);
            }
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
