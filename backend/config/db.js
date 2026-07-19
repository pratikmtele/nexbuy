import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const connectionInstance = await mongoose.connect(
      `${process.env.MONGODB_URI}/Nexbuy`,
    );

    console.log(
      "DB Connected with instance, ",
      connectionInstance.connection.host,
    );
  } catch (error) {
    console.log("DB Error: ", error.message);
  }
};
