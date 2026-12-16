const mongoose = require("mongoose")

async function connectToDB(){
  try{
  
  await mongoose.connect(process.env.MONGO_URI)

  console.log("Connected to Database:",mongoose.connection.name)
  }
  catch(err){
    console.log(err)
  }
}

module.exports = connectToDB