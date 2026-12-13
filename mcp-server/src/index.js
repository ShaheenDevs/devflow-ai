import {createApp} from "./app.js";
import {createDatabase} from "./db/index.js";
import {createGithubAuthRouter} from "./auth/github-router.js";
import {createGithubOAuthClient} from "./github/oauth.js";
const env=process.env;let githubAuthRouter=null;
const dbReady=["DB_HOST","DB_NAME","DB_USERNAME","DB_PASSWORD"].every(k=>typeof env[k]==="string"&&env[k].length>0);
const oauthReady=Boolean(env.GITHUB_APP_CLIENT_ID&&env.GITHUB_APP_CLIENT_SECRET&&env.GITHUB_APP_CALLBACK_URL&&env.TOKEN_ENCRYPTION_KEY&&env.SESSION_SIGNING_KEY);
if(dbReady&&oauthReady){const{sequelize,models}=createDatabase(env);const githubClient=createGithubOAuthClient({clientId:env.GITHUB_APP_CLIENT_ID,clientSecret:env.GITHUB_APP_CLIENT_SECRET,redirectUri:env.GITHUB_APP_CALLBACK_URL});githubAuthRouter=createGithubAuthRouter({models,sequelize,githubClient,env})}
const app=createApp({githubAuthRouter}),port=Number(env.PORT||3000),host=env.HOST||"0.0.0.0";
const httpServer=app.listen(port,host,()=>console.log("DevFlow AI MCP server listening on "+host+":"+port));
httpServer.headersTimeout=15000;httpServer.requestTimeout=120000;httpServer.keepAliveTimeout=5000;httpServer.maxRequestsPerSocket=1000;
function shutdown(){httpServer.close(()=>process.exit(0))}
process.once("SIGINT",shutdown);process.once("SIGTERM",shutdown);
