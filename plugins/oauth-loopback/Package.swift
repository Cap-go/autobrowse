// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "CapgoOauthLoopback",
    platforms: [.iOS(.v16)],
    products: [
        .library(name: "CapgoOauthLoopback", targets: ["OAuthLoopbackPlugin"])
    ],
    dependencies: [
        .package(name: "capacitor-ios", path: "../../../ios/App/CapApp-SPM/symlinks/capacitor-ios")
    ],
    targets: [
        .target(
            name: "OAuthLoopbackPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-ios")
            ],
            path: "ios/Sources/OAuthLoopbackPlugin"
        )
    ]
)
