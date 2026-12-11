package com.civicfix.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Page routes. Authentication itself is handled by Firebase Auth in the browser
 * (see auth.js); these methods only serve the HTML templates.
 */
@Controller
public class HomeController {

    // http://localhost:8080/
    @GetMapping("/")
    public String home() {
        return "index";
    }

    @GetMapping("/login")
    public String login() {
        return "login";
    }

    @GetMapping("/register")
    public String register() {
        return "register";
    }

    @GetMapping("/citizen/dashboard")
    public String citizenDashboard() {
        return "citizen-dashboard";
    }

    @GetMapping("/citizen/report")
    public String reportIssue() {
        return "report-issue";
    }

    @GetMapping("/admin/dashboard")
    public String adminDashboard() {
        return "admin-dashboard";
    }
}