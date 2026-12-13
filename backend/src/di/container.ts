import { registerAnalysisDependencies } from "./analysis.container.js";
import { registerLeadDependencies } from "./lead.container.js";
import { registerSettingsDependencies } from "./settings.container.js";
import { registerBannerDependencies } from "./banner.container.js";
import { registerBlogDependencies } from "./blog.container.js";
import { registerBookingDependencies } from "./booking.container.js";
import { registerChapterDependencies } from "./chapter.container.js";
import { registerClassDependencies } from "./class.container.js";
import { registerCommonDependencies } from "./common.container.js";
import { registerFacultyDependencies } from "./faculty.container.js";
import { registerFacultySlotDependencies } from "./faculty.slot.container.js";
import { registerMediaDependencies } from "./media.container.js";
import { registerNotificationDependencies } from "./notification.container.js";
import { registerStudentDependencies } from "./student.container.js";
import { registerSubjectDependencies } from "./subject.container.js";
import { registerSubjectVariantDependencies } from "./subject.variant.container.js";
import { registerSyllabusDependencies } from "./syllabus.container.js";
import { registerTestimonialDependencies } from "./testimonial.container.js";
import { registerUserDependencies } from "./user.container.js";

registerCommonDependencies();
registerMediaDependencies();
registerUserDependencies();
registerClassDependencies();
registerSyllabusDependencies();
registerSubjectDependencies();
registerSubjectVariantDependencies();
registerChapterDependencies();
registerFacultySlotDependencies();   // must come before Faculty (use cases depend on it)
registerFacultyDependencies();
registerStudentDependencies();
registerNotificationDependencies(); // before Booking (booking use cases notify students)
registerBookingDependencies();
registerBannerDependencies();
registerTestimonialDependencies();
registerBlogDependencies();
registerAnalysisDependencies();
registerLeadDependencies();
registerSettingsDependencies();

export { container } from "tsyringe";
