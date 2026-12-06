# Deployment Guide

> No AWS or Vercel resources are created by this repository. Deploy only after reviewing costs and IAM permissions.

## 1. Local development

```powershell
npm ci
npm run server
npm start
```

The local server is a mock preview. It does not call Stable Diffusion or create AWS resources.

## 2. Configure AWS

Create the S3 bucket and SageMaker endpoint. The Lambda region must match both the SageMaker endpoint and S3 bucket region.

Lambda environment variables:

- `AWS_SM_EP`: SageMaker endpoint name
- `OUT_S3_BUCKET_NAME`: private S3 bucket name
- `AWS_REGION`: AWS region such as `us-east-1`
- `ALLOWED_ORIGIN`: Vercel origin such as `https://your-project.vercel.app`

The Lambda role needs only:

- `sagemaker:InvokeEndpoint` for the exact endpoint ARN
- `s3:PutObject` and `s3:GetObject` for `arn:aws:s3:::bucket-name/generated/*`
- standard Lambda CloudWatch Logs permissions

Configure API Gateway proxy integration for `POST /test/stabled`. Configure OPTIONS with CORS headers and the exact allowed Vercel origin. API Gateway may require the response header `Access-Control-Allow-Origin` to match the allowed origin.

Do not store AWS access keys in the React project.

## 3. Deploy the Lambda

Package the Python handler and dependencies for the Lambda runtime:

```powershell
mkdir lambda-package
Copy-Item backend/lambda_function.py lambda-package/
pip install -r backend/requirements.txt -t lambda-package
Compress-Archive -Path lambda-package/* -DestinationPath lambda.zip -Force
```

Upload `lambda.zip` through the AWS console or your IaC pipeline. Set Lambda timeout to at least 5 minutes and memory to at least 1024 MB. Use a SageMaker endpoint only if you understand its capacity and billing.

## 4. Deploy the React app to Vercel

1. Push this repository to GitHub only after your approval.
2. Import the repository in Vercel.
3. Keep framework preset **Create React App**.
4. Set `REACT_APP_API_URL` to the complete API Gateway POST URL.
5. Deploy.

The API environment variable is intentionally public. It does not grant AWS access.

## 5. Attach the project to Medium

Use `MEDIUM_ARTICLE.md` as a Medium draft. Medium is a separate platform; the article can link to:

- the public Vercel project URL
- the GitHub repository
- architecture diagrams or screenshots

Do not include AWS account IDs, endpoint names, bucket names, keys, or credentials in the article.

## 6. GitHub preparation

Before pushing:

- confirm `.env.local` is not tracked
- confirm no AWS credentials appear in repository files
- confirm the SageMaker endpoint is not running unless intentionally needed
- run `npm ci`, `npm test`, and `npm run build`

No GitHub push or AWS deployment should occur automatically.
