import io
import json
import os
import uuid
import base64

import boto3
import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np


MAX_PROMPT_LENGTH = 500


def get_env(name):
    value = os.environ.get(name, '').strip()
    if not value:
        raise RuntimeError(f'Missing required environment variable: {name}')
    return value


def cors_headers():
    allowed_origin = os.environ.get('ALLOWED_ORIGIN', '').strip()
    headers = {
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        'Access-Control-Allow-Methods': 'OPTIONS,POST',
        'Content-Type': 'application/json',
    }
    if allowed_origin:
        headers['Access-Control-Allow-Origin'] = allowed_origin
    return headers


def response(status_code, payload):
    return {
        'statusCode': status_code,
        'headers': cors_headers(),
        'body': json.dumps(payload),
    }


def parse_request(event):
    if not isinstance(event, dict):
        raise ValueError('Invalid Lambda event.')

    body = event.get('body')
    if isinstance(body, str):
        try:
            payload = json.loads(body)
        except json.JSONDecodeError as exc:
            raise ValueError('Request body must be valid JSON.') from exc
    elif isinstance(body, dict):
        payload = body
    elif 'data' in event:
        payload = event
    else:
        raise ValueError('Request body must contain a "data" prompt.')

    prompt = payload.get('data') if isinstance(payload, dict) else None
    if not isinstance(prompt, str):
        raise ValueError('Request body must contain a string "data" prompt.')

    prompt = prompt.strip()
    if not prompt:
        raise ValueError('Prompt "data" is required.')
    if len(prompt) > MAX_PROMPT_LENGTH:
        raise ValueError(f'Prompt must be {MAX_PROMPT_LENGTH} characters or fewer.')

    return prompt


def query_endpoint(prompt, endpoint_name, region):
    runtime = boto3.client('sagemaker-runtime', region_name=region)
    response = runtime.invoke_endpoint(
        EndpointName=endpoint_name,
        ContentType='application/json',
        Accept='application/json',
        Body=json.dumps({'prompt': prompt}).encode('utf-8'),
    )
    return response


def parse_response(query_response):
    response_dict = json.loads(query_response['Body'].read().decode('utf-8'))
    image = response_dict.get('generated_image')
    prompt = response_dict.get('prompt')
    if image is None:
        raise RuntimeError('SageMaker response did not contain generated_image.')

    if isinstance(image, str):
        encoded = image.split(',', 1)[-1]
        try:
            from PIL import Image
            image = np.array(Image.open(io.BytesIO(base64.b64decode(encoded))).convert('RGB'))
        except Exception:
            raise RuntimeError('SageMaker generated_image was not valid base64 image data.')

    if not isinstance(prompt, str):
        prompt = ''
    return image, prompt


def upload_image(image, prompt, bucket_name, region):
    figure = plt.figure(figsize=(12, 12))
    try:
        plt.imshow(np.array(image))
        plt.axis('off')
        if prompt:
            plt.title(prompt[:MAX_PROMPT_LENGTH])

        image_data = io.BytesIO()
        plt.savefig(image_data, format='png', bbox_inches='tight')
        image_data.seek(0)

        object_key = f'generated/{uuid.uuid4()}.png'
        s3_client = boto3.client('s3', region_name=region)
        s3_client.put_object(
            Bucket=bucket_name,
            Key=object_key,
            Body=image_data.getvalue(),
            ContentType='image/png',
            ServerSideEncryption='AES256',
        )

        return s3_client.generate_presigned_url(
            'get_object',
            Params={'Bucket': bucket_name, 'Key': object_key},
            ExpiresIn=3600,
        )
    finally:
        plt.close(figure)


def lambda_handler(event, context):
    try:
        prompt = parse_request(event)
        endpoint_name = get_env('AWS_SM_EP')
        bucket_name = get_env('OUT_S3_BUCKET_NAME')

        region = os.environ.get('AWS_REGION') or os.environ.get('AWS_DEFAULT_REGION')
        if not region:
            raise RuntimeError('Missing Lambda runtime region.')

        query_response = query_endpoint(prompt, endpoint_name, region)
        image, returned_prompt = parse_response(query_response)
        url = upload_image(image, returned_prompt or prompt, bucket_name, region)

        return response(200, {'url': url})
    except ValueError as exc:
        return response(400, {'error': str(exc), 'code': 'INVALID_REQUEST'})
    except RuntimeError as exc:
        return response(500, {'error': str(exc), 'code': 'BACKEND_CONFIGURATION_ERROR'})
    except Exception:
        return response(500, {
            'error': 'Image generation failed. Check CloudWatch logs for backend details.',
            'code': 'IMAGE_GENERATION_FAILED',
        })
