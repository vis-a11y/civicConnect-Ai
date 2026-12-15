import Department from "../models/Department.js";

export const findDepartmentForCategory = async (category) => {
  return Department.findOne({
    categories: category,
    isActive: true
  });
};