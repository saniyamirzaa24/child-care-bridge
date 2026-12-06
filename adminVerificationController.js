import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Therapist from "../models/Therapist.js";

// Re-export getAllProfessionals and updateVerificationStatus from adminController
export { getAllProfessionals, updateVerificationStatus } from "./adminController.js";