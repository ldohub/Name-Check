# ระบบเช็คชื่อนักศึกษาด้วย Dynamic QR Code (Bangkok University)

ระบบเช็คชื่อเข้าเรียนของนักศึกษาโดยการตรวจสอบสิทธิ์ความปลอดภัยผ่าน Dynamic QR Code และแบ่งแยกสิทธิ์บัญชีองค์กรอย่างรัดกุม โดยพัฒนาด้วย **React 19**, **Vite**, และ **Firebase client SDK**

---

## 🎯 ฟีเจอร์หลัก (Core Features)

1. **Google Sign-In Authenticator**: ล็อคอินง่ายและปลอดภัยผ่านบัญชี Google
2. **Domain-Based Role Routing**: แยกประเภทผู้ใช้โดยอัตโนมัติจากอีเมลสถาบัน:
   - บัญชีคณาจารย์ผู้สอน (`@bu.ac.th`) -> **Teacher Dashboard**
   - บัญชีนักศึกษา (`@bumail.net`) -> **Student Dashboard**
   - บัญชีอื่นนอกเหนือเงื่อนไข -> **Access Denied Page** (ระงับสิทธิ์การใช้งาน พร้อมตัวเลือกสลับบัญชี)
3. **Firestore profile syncing**: ตรวจจับ บันทึกและซิงค์โปรไฟล์ของผู้ใช้แต่ละคนโดยอัตโนมัติที่ `users/{uid}`
4. **Attribute-Based Access Control (ABAC)**: ป้องกันสิทธิ์การสวมรอยระบบ (เช่น บัญชีนักศึกษาเคลมสิทธิ์อาจารย์ในกฎความปลอดภัย)
5. **Responsive and Accessible UI**: การออกแบบเน้นการใช้งานบนอุปกรณ์พกพาเป็นหลัก (Mobile-First) และเว้นช่องว่าง (Whitespace) ที่เหมาะสม

---

## 🔒 กฎความปลอดภัย (Firestore Security Rules)

ระบบมาพร้อมไฟล์ `firestore.rules` แบบ **Zero-Trust** และ **Attribute-Based Access Control**:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 1. ปิดกั้นการอ่านเขียนไฟล์ดั้งเดิม (Default Deny)
    match /{document=**} {
      allow read, write: if false;
    }

    match /users/{uid} {
      allow read: if isOwner(uid);

      allow create: if isOwner(uid) 
        && isEmailVerified()
        && isValidId(uid)
        && isValidUser(incoming())
        && incoming().createdAt == request.time
        && incoming().lastLoginAt == request.time;

      allow update: if isOwner(uid)
        && isEmailVerified()
        && isValidId(uid)
        && isValidUser(incoming())
        && incoming().createdAt == existing().createdAt
        && incoming().lastLoginAt == request.time
        && incoming().diff(existing()).affectedKeys().hasOnly(['lastLoginAt', 'displayName', 'photoURL', 'domain', 'role', 'isActive']);
    }
  }
}
```

*หมายเหตุ: ด้านความปลอดภัย กฎนี้ใช้ฟังก์ชันตรวจสอบปลายทางของโดเมนอีเมลตรงจาก auth token คู่อัตรารูท ทำให้มั่นใจว่าผู้ใช้ไม่สามารถเลี่ยงฟีดหรือแก้ไขบทบาทเป็นผู้สอนเองได้โดยเด็ดขาด*

---

## 🌐 การติดตั้งสำหรับพร้อมใช้งานบริการบน Netlify และ GitHub Sync (Zero-Config Deployment)

โปรเจกต์นี้ได้รับการกำหนดค่าให้เป็นแบบ **Zero-Config Deployment** เมื่อนำขึ้นสู่ Netlify:

1. **ไม่ต้องตั้งค่า Environment Variables ใน Netlify**: 
   ระบบดึงการจำลองติดตั้งผ่านข้อมูลไฟล์ `firebase-applet-config.json` ซึ่งติดตามการแชร์โค้ดทาง Git เสมอ ดังนั้นหากเชื่อมต่อกับ Netlify จะสามารถ Build และใช้งานเชื่อมโยงกับ Firebase Firestore Database ตรงรุ่นได้ทันทีโดยไม่ต้องไปประกาศตัวแปรสภาพแวดล้อม (Environment Variables) 6 ชุดใดๆ เพิ่มเติมใน Dashboard

2. **การทำงานของ `netlify.toml`**:
   เราได้เพิ่มไฟล์ `netlify.toml` ไว้ในโฟลเดอร์หลัก (Root Directory) ของโปรเจกต์เรียบร้อย ซึ่งรับหน้าที่หลักในการควบคุมการสร้างแอปพลิเคชันและการนำส่งดังนี้:
   - กำหนด Build Command: `npm run build`
   - กำหนดโฟลเดอร์สำหรับ Publish: `dist`
   - **ระบบ redirect SPA (Single Page Application)**: มีการเขียนเงื่อนไข Redirect rules (`/* -> /index.html 200`) ไว้ เพื่อป้องกันระบบหน้าเว็บพังหรือขึ้นเว็บ `404 Not Found` เมื่อผู้ใช้ทำการกดรีเฟรชหน้าเว็บหรือป้อน URL ตัวอย่างเช่น `/teacher/courses` หรือ `/student` เข้าโดยตรง

---

## 🛠️ ขั้นตอนการซิงค์รหัสโค้ดไปสู่ GitHub และ Deploy บน Netlify

### ข้อ 1: ทำการ Sync โปรเจกต์ไปสร้างบน GitHub
คุณสามารถ Sync โค้ดทั้งหมดไปที่ GitHub ได้อย่างง่ายดายโดยทำผ่านแถบเมนูข้างเคียง:
1. กดที่ไอคอนฟันเฟือง (Settings) ที่มุมซ้ายล่างหรือมุมบนของหน้าต่างสนทนา AI Studio
2. เลือกปุ่ม **Export to GitHub**
3. ลงชื่อเข้าใช้ (Authorize) และเชื่อมต่อกับ GitHub Account ของตนเอง
4. เลือกสร้าง Repository ใหม่ (เช่น `bu-qrcode-attendance`)
5. โค้ดทั้งหมดจะกระทำการสร้างและ Sync ข้อมูลไปไว้บน Repository นั้นโดยอัตโนมัติ

### ข้อ 2: ทำการ Deploy เข้าสู่ Netlify ด้วยปุ่มเดียว
1. สมัครใช้งานและลงชื่อเข้าคลังควบคุมที่ [Netlify.com](https://www.netlify.com/)
2. คลิกปุ่ม **Add new site** -> **Import from an existing project**
3. เลือกผู้ให้บริการซอร์สโค้ดเป็น **GitHub**
4. ทำการค้นหาและเลือก Repository `bu-qrcode-attendance` ที่คุณซิงค์ไปในตัวเลือกข้อแรก
5. **ทุกอย่างจะทำงานโดยอัตโนมัติ (Zero-Config)**: 
   - Netlify จะนำข้อมูลจาก `netlify.toml` ไปตั้งค่า Build Command เป็น `npm run build` และ Publish directory เป็น `dist` ให้ทันทีโดยที่คุณไม่ต้องกรอกหรือแก้ค่าใดๆ ด้วยมือ
6. กดปุ่ม **Deploy `<Project Name>`**
7. รอประมาณ 30-40 วินาที หน้าเว็บไซต์ Dynamic QR Code Attendance ของคุณจะขึ้นสถานะสำเร็จและคุณจะได้รับ Link URL ความปลอดภัยพร้อมนำไปส่งใช้งานจริง!

---

## 📂 โครงสร้างหลักของไฟล์ระบบ (Project File Tree)

- `/firestore.rules` - สคริปต์ประกาศสิทธิ์ความปลอดภัย Firestore Rules
- `/src/firebase.ts` - แหล่งรวมการเชื่อมต่อเชื่อมโยง Firebase Core, Auth, Firestore และ Diagnostic Error Handler
- `/src/types.ts` - ประกาศหัวข้อ interface ค่ายกเลิกบทบาทแบบเข้มงวด
- `/src/auth/AuthProvider.tsx` - ตัวกลางคุมสิทธิ์ตรวจสอบ และซิงค์สถานะ
- `/src/routes/Router.tsx` - ระบบจำลองพอร์ต pathname-routing สำหรับ Netlify-compatibility
- `/src/routes/ProtectedRoute.tsx` - ฝาครอบรักษาเส้นทางตามเลเวลบทบาทที่ผ่านการรับรองความถูกต้อง
- `/src/pages/LandingPage.tsx` - หน้าลงทะเบียน/ล็อคอินต้อนรับ
- `/src/pages/TeacherDashboard.tsx` - คอนโซลอาจารย์ผู้สอน แสดงสถิติจำลองและเครื่องมือ
- `/src/pages/StudentDashboard.tsx` - คอนโซลผู้เรียน แสดงยอดสถิติและการสแกน
- `/src/pages/AccessDenied.tsx` - ด่านกักกันสิทธิ์ผู้เข้าใช้งานที่ใช้อีเมลผิดประเภท
