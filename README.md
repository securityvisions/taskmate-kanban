# تسک‌میت | TaskMate

<p align="center">
  <strong>تختهٔ کانبان فارسی (RTL) با معماری شی‌گرا، اصول SOLID و ذخیره‌سازی محلی</strong>
  <br />
  پروژهٔ درس مهندسی نرم‌افزار — پیاده‌سازی‌شده با TypeScript، React، Vite و آزمون‌های خودکار Playwright
</p>

<p align="center">
  <a href="https://securityvisions.github.io/taskmate-kanban/"><strong>🌐 اجرای نسخهٔ زنده (GitHub Pages)</strong></a>
  &nbsp;·&nbsp;
  <a href="https://securityvisions.github.io/taskmate-kanban/film/taskmate-v2.mp4"><strong>🎬 تماشای فیلم معرفی (۳۹ ثانیه)</strong></a>
</p>

---

## 🎬 فیلم معرفی پروژه (از اولین کارت تا تحویل پروژه)

[![تماشای فیلم معرفی تسک‌میت — برای پخش کلیک کنید](public/film/poster-v2.webp)](https://securityvisions.github.io/taskmate-kanban/film/taskmate-v2.mp4)

> برای تماشای مستقیم ویدیو (1080p، ۳۹.۲ ثانیه، حجم ۵.۴ مگابایت، با صدای استریو و بدون گفتار) روی تصویر بالا کلیک کنید یا [لینک مستقیم فیلم](https://securityvisions.github.io/taskmate-kanban/film/taskmate-v2.mp4) را باز کنید. در نسخهٔ زندهٔ وب‌سایت نیز دکمهٔ **«تماشای فیلم»** در نوار بالایی قرار دارد و ویدیو فقط پس از کلیک بارگیری می‌شود.

---

## معرفی پروژه

**تسک‌میت (TaskMate)** یک سامانهٔ مدیریت وظایف بر پایهٔ متدولوژی **کانبان (Kanban)** با پشتیبانی بومی از زبان فارسی، جهت راست‌به‌چپ (RTL) و تقویم شمسی است که به‌عنوان پروژهٔ عملی درس **مهندسی نرم‌افزار** طراحی و پیاده‌سازی شده است.

هدف اصلی پروژه، نمایش پیاده‌سازی تمیز یک برنامهٔ وب مدرن بدون وابستگی به سرور است؛ به‌گونه‌ای که لایهٔ **مدل دامنه (Domain Model)** به‌صورت کاملاً شی‌گرا و مستقل از فریم‌ورک رابط کاربری (React) طراحی شده، از الگوهای طراحی استاندارد و اصول **SOLID** پیروی می‌کند و با آزمون‌های واحد و سرتاسری (Unit & E2E) پوشش داده شده است.

![پیش‌نمایش تختهٔ تسک‌میت با تم مونوکروم تاریک](docs/preview.png)

<p align="center">
  <img src="docs/mobile.png" width="31%" alt="نمای موبایل ستون برای انجام" />
  <img src="docs/editor.png" width="31%" alt="ویرایشگر کارت و چک‌لیست مراحل" />
  <img src="docs/focus.png" width="31%" alt="زمان‌سنج تمرکز روی یک کارت" />
</p>

---

## نیازمندی‌های سیستم (SRS)

### نیازمندی‌های عملکردی (Functional Requirements)
- **مدیریت ستون‌ها:** ساخت، تغییر نام، جابه‌جایی ترتیب، تعیین ستون پایان (Done) و حذف ستون (با تأییدیه و امکان بازگشت).
- **مدیریت کارت‌ها (CRUD):** ساخت، ویرایش، حذف، تکمیل سریع و جابه‌جایی کارت‌ها بین ستون‌ها با ماوس، لمس (Touch) و صفحه‌کلید.
- **افزودن سریع با پارسر متادیتای فارسی:** تشخیص خودکار برچسب (`#پژوهش`)، موعد (`@امروز`، `@فردا`، `@پس‌فردا`) و اولویت (`!کم`، `!متوسط`، `!زیاد`، `!فوری`) در یک خط.
- **جزئیات کارت:** توضیح، چک‌لیست مراحل (Subtasks) با نمایش درصد پیشرفت، تقویم شمسی، اولویت ۴سطحی، برچسب و تصویر جلد.
- **جست‌وجو، فیلتر و مرتب‌سازی:** جست‌وجوی هوشمند با یکسان‌سازی حروف فارسی/عربی (`ی/ي`، `ک/ك`)، نیم‌فاصله و ارقام؛ ترکیب فیلترها و تغییر نما بین تخته و فهرست.
- **حالت تمرکز (Focus Timer):** تایمر ۱۵، ۲۵ و ۴۵ دقیقه‌ای متصل به کارت انتخابی با حفظ وضعیت پس از رفرش صفحه.
- **تاریخچهٔ تغییرات (Undo / Redo):** بازگشت و اعمال دوباره تا ۴۰ تغییر اخیر در نشست جاری.
- **ذخیره‌سازی امن در مرورگر:** ذخیرهٔ خودکار در `localStorage` همراه با اعتبارسنجی ساختار داده و جلوگیری از بازنویسی داده‌های خراب.

### نیازمندی‌های غیرعملکردی (Non-Functional Requirements)
- **کارایی (Performance):** کشیدن‌ورها کردن روان (۶۰fps)، بارگیری تنبل (Lazy) ویدیو و حجم بستهٔ خروجی سبک.
- **دسترس‌پذیری (Accessibility):** رعایت استاندارد WCAG AA، ناوبری کامل با صفحه‌کلید، احترام به `prefers-reduced-motion` و بررسی خودکار با `axe-core`.
- **واکنش‌گرایی (Responsiveness):** پشتیبانی کامل از عرض `360px` (موبایل) تا نمایشگرهای `4K`.
- **آزمون‌پذیری و نگهداری‌پذیری:** جداسازی کامل منطق دامنه از React برای اجرای آزمون‌های واحد مستقل از DOM.

---

## معماری، شی‌گرایی (OOP) و اصول SOLID

لایهٔ هستهٔ برنامه در پوشهٔ [`src/board/`](src/board/) با رویکرد **Domain-Driven Design (DDD)** و **برنامه‌نویسی شی‌گرا (OOP)** از لایهٔ نمایش جدا شده است:

### اصول شی‌گرایی و SOLID در کدبیس

| اصل | پیاده‌سازی در تسک‌میت | مسیر کد |
| --- | --- | --- |
| **کپسوله‌سازی (Encapsulation)** | شمارندهٔ `nextNumber` و قوانین اعتبارسنجی عنوان/ستون درون کلاس‌های `KanbanBoard`، `BoardColumn` و `Task` محافظت می‌شوند. | [`src/board/domain.ts`](src/board/domain.ts) |
| **مسئولیت واحد (SRP)** | هر ماژول یک مسئولیت مشخص دارد: دامنه (`domain.ts`)، ذخیره‌سازی (`storage.ts`)، جست‌وجو و فیلتر (`queries.ts`)، پارسر متن (`quickAdd.ts`)، تقویم شمسی (`format.ts`). | [`src/board/`](src/board/) |
| **باز/بسته (OCP)** | معیارهای فیلتر و مرتب‌سازی بدون تغییر کلاس‌های دامنه قابل گسترش هستند و لایهٔ مخزن با پیاده‌سازی `BoardRepository` قابل توسعه به هر بستر ذخیره‌سازی است. | [`src/board/queries.ts`](src/board/queries.ts) · [`src/board/storage.ts`](src/board/storage.ts) |
| **جایگزینی لیسکوف (LSP)** | هر پیاده‌سازی از `BoardRepository` (`LocalStorageBoardRepository` یا `InMemoryBoardRepository`) بدون تغییر رفتار قابل جایگزینی است. | [`src/board/storage.ts`](src/board/storage.ts) |
| **تفکیک واسط (ISP)** | وابستگی ذخیره‌سازی فقط به `StoragePort = Pick<Storage, "getItem" \| "setItem">` محدود شده تا تست و جایگزینی ساده باشد. | [`src/board/storage.ts`](src/board/storage.ts) |
| **وارونگی وابستگی (DIP)** | کنترلر تخته (`useBoard`) به قرارداد انتزاعی `BoardRepository` وابسته است نه به `window.localStorage` به‌صورت مستقیم. | [`src/board/useBoard.ts`](src/board/useBoard.ts) |

### الگوهای طراحی (Design Patterns)
- **Aggregate Root & Entity (`KanbanBoard` / `BoardColumn` / `Task`):** تمام تغییرات کارت‌ها و ستون‌ها از طریق ریشهٔ تجمیع `KanbanBoard` اعمال می‌شوند تا ناوردهای دامنه (حداقل یک ستون، یکتا بودن شماره‌ها، هماهنگی ستون پایان) همیشه حفظ شوند.
- **Repository Pattern (`BoardRepository`):** جداسازی منطق اعتبارسنجی و ذخیره‌سازی (`LocalStorageBoardRepository` و `InMemoryBoardRepository`) از دامنه و رابط کاربری.
- **Memento & Prototype Pattern (`toJSON()` / `copy()`):** هر تغییر روی یک کپی تمیز از تخته اعمال می‌شود و اسنپ‌شات قبلی در پشتهٔ `past/future` (تا ۴۰ گام) برای Undo/Redo نگهداری می‌شود.
- **Immutable Value Update (`Task.withChanges()`):** کلاس `Task` تغییرناپذیر است و هر ویرایش نمونهٔ جدیدی برمی‌گرداند تا اشیاء تغییرنکرده در تاریخچه قابل اشتراک‌گذاری باشند.
- **Parser / Factory (`parseQuickEntry`):** تبدیل رشتهٔ ورودی فارسی به ساختار متادیتای کارت بدون آلوده کردن منطق فرم‌ها.

---

## نمودارهای UML

### نمودار کلاس‌ها (Class Diagram)

```mermaid
classDiagram
  direction TB

  class BoardRepository {
    <<interface>>
    +load() KanbanBoard | null
    +save(board: KanbanBoard) void
  }

  class LocalStorageBoardRepository {
    -storage: StoragePort
    +load() KanbanBoard | null
    +save(board: KanbanBoard) void
  }

  class InMemoryBoardRepository {
    -snapshot: BoardSnapshot | null
    +load() KanbanBoard | null
    +save(board: KanbanBoard) void
  }

  class KanbanBoard {
    +title: string
    +columns: BoardColumn[]
    +doneColumnId: string | null
    -nextNumber: number
    +total: number
    +completed: number
    +addColumn(title: string) BoardColumn
    +moveColumn(id: string, offset: -1 | 1) void
    +removeColumn(id: string) void
    +addTask(columnId: string, details: TaskDetails) Task
    +updateTask(id: string, patch: Partial~TaskDetails~) void
    +moveTask(id: string, columnId: string, index?: number) void
    +removeTask(id: string) void
    +copy() KanbanBoard
    +toJSON() BoardSnapshot
  }

  class BoardColumn {
    +id: string
    +title: string
    +tasks: Task[]
    +insert(task: Task, index?: number) void
    +rename(title: string) void
  }

  class Task {
    +id: string
    +number: number
    +title: string
    +description: string
    +label: string
    +priority: Priority
    +due: string
    +steps: Step[]
    +cover: Cover
    +completedSteps: number
    +withChanges(patch: Partial~TaskDetails~) Task
  }

  class Step {
    +id: string
    +title: string
    +done: boolean
  }

  BoardRepository <|.. LocalStorageBoardRepository : implements
  BoardRepository <|.. InMemoryBoardRepository : implements
  BoardRepository ..> KanbanBoard : loads / saves
  KanbanBoard "1" *-- "1..*" BoardColumn : owns
  BoardColumn "1" *-- "0..*" Task : orders
  Task "1" *-- "0..*" Step : contains
```

### نمودار توالی ثبت تغییر و واگرد (Sequence Diagram)

```mermaid
sequenceDiagram
  actor User as کاربر
  participant UI as BoardCanvas / UI
  participant Ctrl as useBoard (Controller)
  participant Domain as KanbanBoard (Domain)
  participant Repo as BoardRepository

  User->>UI: جابه‌جایی یا ویرایش کارت
  UI->>Ctrl: commit(message, mutate)
  Ctrl->>Domain: next = current.copy()
  Ctrl->>Domain: mutate(next)
  Ctrl->>Ctrl: ذخیرهٔ current در پشتهٔ Undo
  Ctrl->>Repo: save(next)
  Repo-->>Ctrl: ذخیرهٔ معتبر در localStorage
  Ctrl-->>UI: به‌روزرسانی state و نمایش پیام واگرد
```

---

## ساختار پروژه

```text
taskmate-kanban/
├── src/
│   ├── board/              # لایهٔ دامنه، مخزن، کنترلر و اجزای کانبان
│   │   ├── domain.ts       # کلاس‌های KanbanBoard، BoardColumn و Task
│   │   ├── storage.ts      # قرارداد BoardRepository و اعتبارسنجی Snapshot
│   │   ├── useBoard.ts     # کنترلر وضعیت و تاریخچهٔ Undo/Redo
│   │   ├── queries.ts      # جست‌وجو، فیلتر و مرتب‌سازی فارسی
│   │   ├── quickAdd.ts     # پارسر متادیتای فارسی (# @ !)
│   │   ├── format.ts       # تاریخ شمسی (Intl) و ارقام فارسی
│   │   ├── drag.ts         # منطق جابه‌جایی کارت‌ها در حالت RTL و فیلترشده
│   │   └── *.tsx           # اجزای رابط کاربری (هدر، ستون، کارت، دیالوگ، تمرکز)
│   ├── components/         # اجزای پایهٔ رابط (Base UI) و نشان‌ها
│   └── styles/             # توکن‌های رنگ مونوکروم و استایل‌های واکنش‌گرا
├── tests/
│   ├── *.test.ts           # ۱۱ آزمون واحد دامنه، تقویم، جست‌وجو و مخزن
│   └── browser/            # ۲۵ آزمون سرتاسری Playwright و دسترس‌پذیری axe
├── public/film/            # ویدیوی معرفی پروژه (5.4MB) و پوستر WebP
└── .github/workflows/      # خط لولهٔ CI/CD برای تست و انتشار خودکار روی Pages
```

---

## میان‌برهای صفحه‌کلید

| عملکرد | کلید |
| --- | --- |
| جست‌وجو و اجرای فرمان | `Ctrl K` یا `/` |
| ساخت کارت جدید | `N` |
| ذخیرهٔ کارت در ویرایشگر | `Ctrl Enter` |
| جابه‌جایی بین نمای تخته و فهرست | `V` |
| باز کردن زمان‌سنج تمرکز | `F` |
| واگرد و انجام دوباره | `Ctrl Z` و `Ctrl Shift Z` |
| راهنمای میان‌برها | `?` |
| جابه‌جایی کارت با کیبورد | روی دستگیره کلید `Space`، انتخاب مقصد با جهت‌نماها و دوباره `Space` (`Esc` برای لغو) |

---

## اجرای محلی، آزمون‌ها و انتشار (CI/CD)

پیش‌نیاز: **Node.js 24** و **npm**

```bash
npm ci
npm run dev
```

| دستور | کاربرد |
| --- | --- |
| `npm run typecheck` | بررسی سخت‌گیرانهٔ TypeScript (`tsc --noEmit`) |
| `npm test` | اجرای ۱۱ آزمون واحد دامنه، تقویم شمسی، جست‌وجو و ذخیره‌سازی |
| `npm run check` | اجرای هم‌زمان بررسی نوع‌ها و آزمون‌های واحد |
| `npm run build` | بررسی نوع‌ها و ساخت نسخهٔ نهایی در `dist/` |
| `npm run test:e2e` | اجرای ۲۵ آزمون مرورگر و دسترس‌پذیری با Playwright |
| `npm run format` | قالب‌بندی یکدست کد با Prettier |

با هر push روی شاخهٔ `main`، گردش کار [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) وابستگی‌ها را نصب می‌کند، `npm run check` و `npm run build` را اجرا می‌کند و نسخهٔ تازه را روی **GitHub Pages** منتشر می‌کند.

---

## مجوز

این پروژه تحت مجوز **MIT** منتشر شده است. جزئیات بیشتر در فایل [LICENSE](LICENSE) آمده است.
