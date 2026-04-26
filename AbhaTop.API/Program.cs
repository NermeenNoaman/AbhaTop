<<<<<<< Updated upstream
using AbhaTop.Domain.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);


var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString));

builder.Services.AddIdentity<ApplicationUser, IdentityRole>()
.AddEntityFrameworkStores<ApplicationDbContext>();
// Add services to the container.

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
=======
using AbhaTop.Application.Mapping;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Hubs;
using AbhaTop.Infrastructure.Repositories;
using AbhaTop.Infrastructure.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// 1. تعريف الـ Connection String مرة واحدة
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");

// 2. إعداد الـ DbContext مع تفعيل خاصية إعادة المحاولة (Retry)
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString, // استخدمنا المتغير هنا
    sqlServerOptionsAction: sqlOptions =>
    {
        // تفعيل حل مشكلة الـ Transient Failure
        sqlOptions.EnableRetryOnFailure(
            maxRetryCount: 5,           // يحاول 5 مرات
            maxRetryDelay: TimeSpan.FromSeconds(30), // أقصى وقت انتظار بين المحاولات
            errorNumbersToAdd: null);
    }));


builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    });

// 2. Identity Configuration
builder.Services.AddIdentity<ApplicationUser, ApplicationRole>(options =>
{
    options.Password.RequireDigit = true;
    options.Password.RequiredLength = 8;
    options.Password.RequireUppercase = true;
    options.User.RequireUniqueEmail = false;
    options.SignIn.RequireConfirmedEmail = false;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

// 3. JWT & Authentication
builder.Services.AddScoped<TokenService>();
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var key = Encoding.UTF8.GetBytes(jwtSettings["Key"]!);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(key)
    };
});

// 4. Register Repositories & Tools
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddAutoMapper(typeof(MappingProfile).Assembly);
builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<ICartRepository, CartRepository>();
builder.Services.AddScoped<ISystemSettingRepository, SystemSettingRepository>();

// إعداد الـ SignalR
builder.Services.AddSignalR();

// 5. إعداد الـ CORS (تأكدي من الاسم هنا)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", // اسم السياسة
        policy => policy.WithOrigins("http://localhost:5174") // بورت الـ Vite/React
                          .AllowAnyMethod()
                          .AllowAnyHeader()
                          .AllowCredentials());
});

var app = builder.Build();

// 6. ترتيب الـ Middleware (مهم جداً للربط)
>>>>>>> Stashed changes
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

<<<<<<< Updated upstream
=======
// تفعيل الـ CORS بنفس الاسم اللي فوق
app.UseCors("AllowReactApp");

app.UseAuthentication();
>>>>>>> Stashed changes
app.UseAuthorization();

app.MapControllers();
app.MapHub<ChatHub>("/chatHub");

<<<<<<< Updated upstream
app.Run();
=======
// 7. Data Seeding
using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<ApplicationRole>>();
    var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
    var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();

    await SeedData.SeedRolesAsync(roleManager);
    await SeedData.SeedAdminAsync(userManager, configuration);
}

app.Run();
>>>>>>> Stashed changes
