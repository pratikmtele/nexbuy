const getAncestors = async (parentId) => {
  if (!parentId) return [];

  const parent = await Category.findById(parentId);

  if (!parent) {
    throw new Error("Parent category not found");
  }

  return [...parent.ancestors, parent._id];
};

export default getAncestors;
