using AbhaTop.Domain.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Data
{
    public static class SeedData
    {
        public static async Task SeedRolesAsync(RoleManager<ApplicationRole> roleManager)
        {
            string[] roles = { "Admin", "Tourist", "TourGuide", "Employee", "Pending" };

            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                {
                    await roleManager.CreateAsync(new ApplicationRole { Name = role });
                }
            }
        }

        public static async Task SeedAdminAsync(
            UserManager<ApplicationUser> userManager,
            IConfiguration configuration)
        {
            var adminSettings = configuration.GetSection("AdminSettings");

            var adminPhone = adminSettings["PhoneNumber"]!;
            var adminPassword = adminSettings["Password"]!;
            var adminFullName = adminSettings["FullName"]!;

            var existingAdmin = await userManager.FindByNameAsync(adminPhone);
            if (existingAdmin == null)
            {
                var admin = new ApplicationUser
                {
                    FullName = adminFullName,
                    UserName = adminPhone,
                    PhoneNumber = adminPhone,
                    PhoneNumberConfirmed = true
                };

                await userManager.CreateAsync(admin, adminPassword);
                await userManager.AddToRoleAsync(admin, "Admin");
            }
        }
    }
}
