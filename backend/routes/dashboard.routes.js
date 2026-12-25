const express = require("express")
const { getDashboard } = require("../controllers/dashboard.controller.js")
const { authUser } = require("../middlewares/auth.middleware.js")

const dashboardRouter = express.Router()

dashboardRouter.get("/", authUser, getDashboard)

module.exports = dashboardRouter
