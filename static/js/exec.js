import * as utils from "./utils.js"
import * as commands from "./commands.js"
const AsyncFunction = (async function () {}).constructor;

async function decode(blob){
    const bytes = await blob.bytes();
    const numEncodings = bytes[0];
    const encoding = [];
    for (let i = 0; i < numEncodings; i++){
        encoding.push(String.fromCharCode(bytes[i + 1]));
    }
    var content = "";
    for (let i = numEncodings + 1; i < bytes.length; i++){
        content += encoding[bytes[i]];
    }
    return content;
}

async function executeJavascript(file, path, commandSplit, stdin){
    const blob = await utils.getFileContent(path);
    const content = await decode(blob);
    var wasm_content = null;
    if (utils.get(path + ".wasm") != null){
        wasm_content = await (await utils.getFileContent(path + ".wasm")).bytes();
    }
    var stdout = "";
    var stderr = "";
    var output = "";
    var stdinIndex = 0;
    let finish;
    const completed = new Promise(resolve => {
        finish = resolve;
    });
    var module = {
        utils: utils,
        commands: commands,
        arguments: commandSplit.slice(1),
        stdin: () => {
            if (stdinIndex >= stdin.length){
                return null;
            }
            return stdin.charCodeAt(stdinIndex++);
        },
        print: (text) => {stdout += text + "\n";output += text + "\n";},
        printErr: (text) => {stderr += text + "\n";output += text + "\n";},
        postRun: () => finish(),
        onAbort: (reason) => { console.error("ABORT:", reason); },
        onExit: (code) => { console.log("EXIT:", code); },
        onRuntimeInitialized: () => {},
    };
    if (wasm_content != null){
        module["wasmBinary"] = wasm_content;
    }
    const code = new AsyncFunction("Module", content);
    const ret = await code(module);
    await completed;
    return [output, utils.filePath, false];
}

async function executeScript(file, path, commandSplit, stdin){
    const content = (await utils.getFileContent(path)).split("\n");
    var commandOutput;
    var path;
    var end;
    var output = "";
    for (const command of content){
        [commandOutput, path, end] = await commands.getCommandOutput(command, "");
        output += commandOutput;
    }
    return [output, utils.filePath, false];
}

export async function executeExecutable(file, path, commandSplit, stdin){
    if (file["type"] != "text"){
        return executeJavascript(file, path, commandSplit, stdin);
    } else {
        return executeScript(file, path, commandSplit, stdin);
    }
}