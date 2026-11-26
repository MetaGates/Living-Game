import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run=promisify(execFile);
// Only these fixed commands reach the Windows command interpreter.
const commands={
  account:["config","get-value","account","--quiet"],
  project:["config","get-value","project","--quiet"],
  token:["auth","print-access-token","--quiet"]
};
async function cloudCli(operation,env=process.env){
  const args=commands[operation],win=process.platform==="win32";
  const result=await run(win?"cmd.exe":"gcloud",win?["/d","/c","gcloud.cmd "+args.join(" ")]:args,{
    windowsHide:true,timeout:18000,env:{...env,CLOUDSDK_CORE_DISABLE_PROMPTS:"1"}
  }).catch(()=>{throw Error("Google Cloud sign-in unavailable. Run gcloud auth login and select your project.");});
  return result.stdout.trim();
}
export async function vertexFromLogin(){
  const [account,project]=await Promise.all([cloudCli("account"),cloudCli("project")]);
  if(!account||!/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(project))throw Error("Select an active Google Cloud account and project.");
  const env={...process.env,CLOUDSDK_CORE_ACCOUNT:account,CLOUDSDK_CORE_PROJECT:project};
  return {provider:"vertex",project,location:process.env.GOOGLE_CLOUD_LOCATION||"global",
    model:process.env.GEMINI_MODEL||"gemini-3.1-flash-lite",token:()=>cloudCli("token",env)};
}
