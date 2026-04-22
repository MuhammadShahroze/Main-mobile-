export type StudentTier = 'guest' | 'registered' | 'pro';

export type SubscriptionStatus = 'active' | 'inactive' | 'expired';

export interface AcademicInfo {
  degree: string;
  field: string;
  institution: string;
  cgpa: string;
  graduationYear: number;
  subjects: string[];
  transcript?: string;
}

export interface Preference {
  countries: string[];
  subjects: string[];
  degreeLevels: string[];
}

export interface UserDocument {
  name: string;
  type: string;
  url: string;
  size: number;
  uploadedAt: string;
}

export type ShortlistItemType = 'program' | 'scholarship';

export interface ShortlistEntry {
  itemType: ShortlistItemType;
  itemId: string;
  addedAt: string;
  _id?: string;
}

export interface StudentUser {
  _id: string;
  name: string;
  email: string;
  role: 'student';
  verified: boolean;
  avatar?: string;
  studentTier: StudentTier;
  subscriptionStatus: SubscriptionStatus;
  profileCompletion: number;
  nationality?: string;
  dateOfBirth?: string;
  phone?: string;
  academicInfo: AcademicInfo[];
  preferences?: Preference;
  documents: UserDocument[];
  shortlist: ShortlistEntry[];
}

export interface Program {
  _id: string;
  title: string;
  university: string;
  country: string;
  degreeLevel: string;
  subjectGroups: string[];
  courseType?: string;
  cgpaRequirement?: string;
  deadline?: string;
  description?: string;
  requirements?: string;
  tuitionFee?: number;
  requiredDocuments?: string[];
}

export type ScholarshipType = 'Fully Funded' | 'Partial' | 'Tuition Waiver';

export interface Scholarship {
  _id: string;
  title: string;
  organization: string;
  type: ScholarshipType;
  country: string;
  subjectGroups: string[];
  cgpaRequirement?: string;
  deadline?: string;
  description?: string;
  requirements?: string;
  requiredDocuments?: string[];
}

export type ApplicationStatus =
  | 'draft'
  | 'pending'
  | 'under_review'
  | 'accepted'
  | 'rejected'
  | 'documents_requested';

export interface ApplicationDocument {
  name: string;
  type: string;
  url: string;
}

export interface Application {
  _id: string;
  studentId: string;
  targetType: ShortlistItemType;
  targetId: string;
  status: ApplicationStatus;
  documents: ApplicationDocument[];
  appliedDate: string;
}

export type NotificationType = 'admission' | 'scholarship' | 'deadline' | 'system';

export interface Notification {
  _id: string;
  recipient: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  relatedId?: string;
  createdAt: string;
  linkTargetType?: ShortlistItemType | 'application';
  linkTargetId?: string;
}

export interface VisaGuide {
  _id: string;
  country: string;
  countryFlag?: string;
  visaType: string;
  processingTime?: string;
  cost?: string;
  requirements: string[];
  steps: string[];
}

export interface Template {
  _id: string;
  name: string;
  category: string;
  description?: string;
  fileUrl: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
