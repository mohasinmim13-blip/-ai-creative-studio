AI CREATIVE STUDIO — সহজ বাংলা নির্দেশিকা
==========================================

গুরুত্বপূর্ণ:
এই ZIP-এ ওয়েবসাইটের প্রাথমিক সম্পূর্ণ কোড আছে।
SVG Vector Studio এখনই কাজ করে—এটি prompt দেখে কিছু editable SVG shape তৈরি করে।
AI Image Generator চালাতে Hugging Face-এর token লাগবে। Free account-এ বর্তমানে নিয়মিত image-generation credit নিশ্চিত নয়; provider/credit/মডেল availability অনুযায়ী খরচ হতে পারে। 8K output নিশ্চিত নয়। কোনো টাকা খরচ করার আগে account-এর billing/credits দেখে নেবেন।

আপনার ZIP-এর ভেতরে:
- public/index.html : ওয়েবসাইটের পেজ
- public/style.css : ডিজাইন
- public/app.js : বাটন, SVG তৈরি ও download
- server.js : AI image API-র সঙ্গে নিরাপদ server connection
- .env.example : token কোথায় দিতে হবে তার নমুনা

কম্পিউটারে চালানোর নিয়ম:
1. Node.js ইনস্টল করুন: https://nodejs.org/
2. ZIP Extract করুন।
3. এই ফোল্ডারটি Terminal/Command Prompt-এ খুলুন।
4. লিখুন: npm install
5. .env.example ফাইলটির নাম বদলে .env করুন।
6. Hugging Face token থাকলে .env ফাইলে HF_TOKEN= এর পরে বসান।
   Token কখনো index.html বা app.js-এ দেবেন না।
7. চালান: npm start
8. Browser-এ খুলুন: http://localhost:3000

AI Token তৈরি:
https://huggingface.co/settings/tokens
Inference permission-সহ token তৈরি করতে হবে। Provider-এর credit/billing আগে যাচাই করুন।

শুধু মোবাইল থাকলে:
Android-এ Termux দিয়ে Node project চালানো সম্ভব, কিন্তু নতুনদের জন্য কঠিন হতে পারে।
সহজ উপায় হলো কম্পিউটার/বিশ্বস্ত অনলাইন Node hosting ব্যবহার করা। Hosting-এ environment variable হিসেবে HF_TOKEN সেট করতে হবে। Token কাউকে দেবেন না।

এই starter-এ কী এখনই কাজ করে:
- Responsive website interface
- SVG vector-style artwork generation
- SVG download
- SVG থেকে PNG/JPG export
- AI image generation API integration point
- Generated image PNG/JPG download

কী এখনো পূর্ণাঙ্গ নয়:
- SVG prompt-to-vector feature একটি basic template builder; এটি full AI vector model নয়।
- AI image API চালাতে provider token/available credits লাগে।
- Model-এর output size provider নির্ধারণ করে; 4K/8K guaranteed নয়।
- Login, user database, cloud gallery, admin dashboard ও production security এখনো যোগ করা হয়নি।

ব্যবহার:
এই কোড নিজের project হিসেবে পরিবর্তন করতে পারবেন। Public website বানানোর আগে rate limiting, abuse protection, privacy notice এবং server-side token security যোগ করুন।
