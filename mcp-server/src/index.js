import {createApp} from "./app.js";
import {createDatabase} from "./db/index.js";
import {createGithubAuthRouter} from "./auth/github-router.js";
import {createOAuthServerRouter} from "./auth/oauth-server.js";
import {createGithubOAuthClient} from "./github/oauth.js";
import {createGithubApi} from "./github/api.js";
const env=process.env;let githubAuthRouter=null,oauthServerRouter=null,sequelize=null,models=null,githubApi=null;
const dbReady=["DB_HOST","DB_NAME","DB_USERNAME","DB_PASSWORD"].every(k=>typeof env[k]==="string"&&env[k].length>0);
const githubReady=Boolean(env.GITHUB_APP_CLIENT_ID&&env.GITHUB_APP_CLIENT_SECRET&&env.GITHUB_APP_CALLBACK_URL&&env.TOKEN_ENCRYPTION_KEY&&env.SESSION_SIGNING_KEY);
const oauthReady=Boolean(env.PUBLIC_BASE_URL&&env.SESSION_SIGNING_KEY);
if(dbReady&&(githubReady||oauthReady)){
 const db=createDatabase(env);sequelize=db.sequelize;models=db.models;
 if(githubReady){
  const githubClient=createGithubOAuthClient({clientId:env.GITHUB_APP_CLIENT_ID,clientSecret:env.GITHUB_APP_CLIENT_SECRET,redirectUri:env.GITHUB_APP_CALLBACK_URL});
  githubAuthRouter=createGithubAuthRouter({models:db.models,sequelize,githubClient,env});
  if(oauthReady)githubApi=createGithubApi({models:db.models,sequelize,encryptionKey:env.TOKEN_ENCRYPTION_KEY,oauthClient:githubClient});
 }
 if(oauthReady)oauthServerRouter=createOAuthServerRouter({models:db.models,sequelize,env});
}
const app=createApp({githubAuthRouter,oauthServerRouter,models,resource:env.MCP_RESOURCE_URL||env.PUBLIC_BASE_URL,githubApi}),port=Number(env.PORT||3000),host=env.HOST||"0.0.0.0";
const httpServer=app.listen(port,host,()=>console.log("DevFlow AI MCP server listening on "+host+":"+port));
httpServer.headersTimeout=15000;httpServer.requestTimeout=120000;httpServer.keepAliveTimeout=5000;httpServer.maxRequestsPerSocket=1000;
async function shutdown(){httpServer.close(async()=>{if(sequelize)await sequelize.close().catch(()=>{});process.exit(0)})}
process.once("SIGINT",shutdown);process.once("SIGTERM",shutdown);
