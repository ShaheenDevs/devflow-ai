const DEFAULT_MAX_KEYS=10000;
function clientKey(req){return req.socket?.remoteAddress||"unknown";}
export function createRateLimiter({windowMs=60000,max=60,now=()=>Date.now(),keyGenerator=clientKey,maxKeys=DEFAULT_MAX_KEYS}={}){
 if(!Number.isSafeInteger(windowMs)||windowMs<1000||!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(maxKeys)||maxKeys<max)throw new TypeError("Invalid rate limiter configuration.");
 const buckets=new Map();
 return function rateLimit(req,res,next){
  const current=now(),key=String(keyGenerator(req)||"unknown").slice(0,200);let bucket=buckets.get(key);
  if(!bucket||bucket.resetAt<=current){bucket={count:0,resetAt:current+windowMs};buckets.set(key,bucket);}
  bucket.count++;
  if(buckets.size>maxKeys){for(const [k,v] of buckets){if(v.resetAt<=current)buckets.delete(k);if(buckets.size<=maxKeys)break;}if(buckets.size>maxKeys)buckets.delete(buckets.keys().next().value);}
  const remaining=Math.max(0,max-bucket.count),resetSeconds=Math.max(1,Math.ceil((bucket.resetAt-current)/1000));
  res.set({"RateLimit-Limit":String(max),"RateLimit-Remaining":String(remaining),"RateLimit-Reset":String(resetSeconds)});
  if(bucket.count>max){res.set("Retry-After",String(resetSeconds));return res.status(429).json({error:"rate_limit_exceeded",retryAfter:resetSeconds});}
  return next();
 };
}
